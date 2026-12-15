"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";

/* ─── Room ─────────────────────────────────────────────────────────────────── */

/** Source illustration grid: every coordinate below is in these units. */
const ROOM_W = 1124;
const ROOM_H = 776;
/** Sprite pixel size on the room grid. 4 matches the artwork's own pixel size. */
const SPRITE_SCALE = 4;
/** Walking speed in room units per second. */
const WALK_SPEED = 62;
/** Milliseconds per foot frame. */
const STEP_MS = 145;

const SPRITE_BASE = "/cg-game/characters-sprite/native";

type Pt = readonly [number, number];

/** Walkway graph: open floor between the furniture. */
const NODES = {
  door: [130, 452],
  pantry: [350, 410],
  gap: [455, 360],
  center: [470, 470],
  d1: [545, 425],
  d2: [618, 492],
  mid: [720, 522],
  rug: [805, 462],
  meetR: [412, 518],
  front: [330, 600],
  west: [165, 528],
  south: [560, 545],
  d3: [712, 640],
  east: [850, 592],
  game: [940, 566],
} as const satisfies Record<string, Pt>;
type NodeId = keyof typeof NODES;

const EDGES: readonly (readonly [NodeId, NodeId])[] = [
  ["door", "pantry"], ["pantry", "gap"], ["gap", "center"], ["pantry", "center"],
  ["center", "d1"], ["center", "meetR"], ["center", "south"], ["d1", "d2"],
  ["d2", "mid"], ["south", "mid"], ["mid", "rug"], ["mid", "d3"], ["mid", "east"],
  ["rug", "east"], ["east", "game"], ["meetR", "front"], ["front", "south"],
  ["front", "west"], ["d3", "east"],
];

/** Shortest walkway routes between every pair of nodes (Floyd–Warshall; 15 nodes). */
const ROUTES: Record<NodeId, Record<NodeId, NodeId[]>> = (() => {
  const ids = Object.keys(NODES) as NodeId[];
  const dist = (a: NodeId, b: NodeId) => Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]);
  const d = {} as Record<NodeId, Record<NodeId, number>>;
  const next = {} as Record<NodeId, Record<NodeId, NodeId | null>>;
  for (const a of ids) {
    d[a] = {} as Record<NodeId, number>;
    next[a] = {} as Record<NodeId, NodeId | null>;
    for (const b of ids) {
      d[a][b] = a === b ? 0 : Infinity;
      next[a][b] = a === b ? b : null;
    }
  }
  for (const [a, b] of EDGES) {
    d[a][b] = d[b][a] = dist(a, b);
    next[a][b] = b;
    next[b][a] = a;
  }
  for (const m of ids) for (const a of ids) for (const b of ids) {
    if (d[a][m] + d[m][b] < d[a][b]) {
      d[a][b] = d[a][m] + d[m][b];
      next[a][b] = next[a][m];
    }
  }
  const routes = {} as Record<NodeId, Record<NodeId, NodeId[]>>;
  for (const a of ids) {
    routes[a] = {} as Record<NodeId, NodeId[]>;
    for (const b of ids) {
      const path: NodeId[] = [a];
      let at = a;
      while (at !== b && next[at][b]) {
        at = next[at][b]!;
        path.push(at);
      }
      routes[a][b] = path;
    }
  }
  return routes;
})();

/** Places people go. Each is reached from its walkway node. */
type Zone = "desk" | "meet" | "pantry" | "lounge" | "game" | "visit";
type Spot = { id: string; zone: Zone; node: NodeId; x: number; y: number; pose: "sit" | "stand"; facing: 1 | -1 };

const SPOTS: readonly Spot[] = [
  // Desks and their chairs
  { id: "desk1", zone: "desk", node: "d1", x: 534, y: 364, pose: "sit", facing: 1 },
  { id: "desk2", zone: "desk", node: "d2", x: 660, y: 432, pose: "sit", facing: 1 },
  { id: "desk3", zone: "desk", node: "d3", x: 643, y: 630, pose: "sit", facing: -1 },
  // Armchairs
  { id: "arm1", zone: "lounge", node: "rug", x: 783, y: 390, pose: "sit", facing: -1 },
  { id: "arm2", zone: "lounge", node: "rug", x: 840, y: 420, pose: "sit", facing: -1 },
  // Meeting table: two stools and two standing places
  { id: "m1", zone: "meet", node: "west", x: 213, y: 503, pose: "sit", facing: 1 },
  { id: "m2", zone: "meet", node: "front", x: 263, y: 528, pose: "sit", facing: 1 },
  { id: "m3", zone: "meet", node: "meetR", x: 414, y: 516, pose: "stand", facing: -1 },
  { id: "m4", zone: "meet", node: "west", x: 160, y: 482, pose: "stand", facing: 1 },
  // Pantry
  { id: "p1", zone: "pantry", node: "pantry", x: 345, y: 405, pose: "stand", facing: -1 },
  { id: "p2", zone: "pantry", node: "gap", x: 425, y: 388, pose: "stand", facing: -1 },
  // Mahjong table
  { id: "g1", zone: "game", node: "game", x: 893, y: 503, pose: "sit", facing: 1 },
  { id: "g2", zone: "game", node: "game", x: 996, y: 505, pose: "sit", facing: -1 },
  // Standing next to someone's seat for a chat
  { id: "v1", zone: "visit", node: "d1", x: 592, y: 428, pose: "stand", facing: -1 },
  { id: "v2", zone: "visit", node: "mid", x: 722, y: 492, pose: "stand", facing: -1 },
  { id: "v3", zone: "visit", node: "front", x: 495, y: 632, pose: "stand", facing: 1 },
  { id: "v4", zone: "visit", node: "rug", x: 800, y: 462, pose: "stand", facing: -1 },
];
const SPOT = Object.fromEntries(SPOTS.map((s) => [s.id, s])) as Record<string, Spot>;
/** Where a visitor stands to talk to whoever is in a home seat. */
const VISIT_FOR: Record<string, string> = { desk1: "v1", desk2: "v2", desk3: "v3", arm1: "v4" };

/* ─── Speech (style, timings and lines follow the game's chatter system) ──── */

type BubbleKind = "info" | "good" | "money";
type Line = readonly [text: string, kind: BubbleKind];
type Exchange = readonly [string, string];

const AGENCY_LINES: readonly Line[] = [
  ["Client wants a call at 4.", "info"],
  ["Sending the weekly update.", "info"],
  ["Approval came through!", "good"],
  ["Feedback round two.", "info"],
  ["New client, nice!", "money"],
];

/** Solo lines by where someone is (from the game's LINES pools). */
const PLACE_LINES: Partial<Record<Zone, readonly Line[]>> = {
  pantry: [["Kopi time.", "info"], ["Need caffeine.", "info"], ["Just a quick break.", "info"], ["Ah, much better.", "good"]],
  lounge: [["Recharging…", "info"], ["Power nap.", "info"], ["Five minutes only…", "info"]],
  game: [["Huat ah!", "money"], ["Pong!", "info"], ["Steady lah.", "info"]],
  meet: [["No blockers.", "info"], ["Let's ship it.", "good"], ["Two launches this week.", "good"]],
};

/** Two-person exchanges by zone (from the game's DIALOG pools). */
const DIALOGUE: Partial<Record<Zone, readonly Exchange[]>> = {
  meet: [
    ["Shall we start?", "Let's go."],
    ["Any blockers?", "No blockers."],
    ["Next slide please.", "Here it is."],
    ["Two launches this week.", "Let's ship it."],
    ["Who's on the SEO report?", "I'll take that brief."],
    ["Agreed.", "Okay, actions."],
  ],
  pantry: [
    ["Kopi or teh?", "Kopi, always."],
    ["Client loved it!", "Shiok, well done."],
    ["Saw the rankings?", "Up again!"],
    ["You tried the AI tool?", "Saves me hours."],
    ["Who finished the milk?", "Not me!"],
  ],
  lounge: [["Comfy?", "Too comfy."], ["Ten more minutes.", "Five!"]],
  game: [["Rematch?", "Prepare to lose."], ["Your turn.", "Watch this."], ["Pong!", "Wah, good hand."]],
  visit: [
    ["Got a minute?", "Sure, what's up?"],
    ["Can you check this?", "Looks good!"],
    ["Brief changed again.", "Of course it did."],
    ["Have the logo files?", "Sending now."],
    ["Nice work today.", "Thanks!"],
    ["Kopi run?", "Kopi C, thanks."],
  ],
};

const CHATTER_GAP_MS = [1800, 4200] as const;
const BUBBLE_MS = 2800;
const REPLY_DELAY_MS = 2200;
const QUIET_AFTER_MS = 9000;

/** How long people stay in each kind of place (ms). */
const DWELL: Record<Zone | "home", readonly [number, number]> = {
  home: [8000, 15000],
  desk: [6000, 9000],
  meet: [9000, 13000],
  pantry: [5000, 8000],
  lounge: [6000, 10000],
  game: [7000, 11000],
  visit: [5500, 7000],
};

/** What people do when they leave their seat, with relative weights. */
const OUTINGS: readonly (readonly [Zone, number])[] = [
  ["meet", 0.28], ["pantry", 0.24], ["visit", 0.2], ["lounge", 0.14], ["game", 0.14],
];

/* ─── Cast ─────────────────────────────────────────────────────────────────── */

type Person = {
  id: string;
  name: string;
  /** Their own seat. */
  home: string;
  /** Always shown above this person. */
  motto?: string;
  /** Work chatter (department lines from the game). */
  lines?: readonly Line[];
};

const STAFF: readonly Person[] = [
  { id: "roger", name: "Roger", home: "desk3", motto: "I'm Roger" },
  {
    id: "ashwin-naidu",
    name: "Ashwin Naidu",
    home: "desk1",
    lines: [
      ["Following up the clinic.", "info"],
      ["Proposal draft is ready.", "info"],
      ["Booked a meeting!", "money"],
      ["Warm lead from a referral.", "good"],
      ["Pipeline looks healthy.", "good"],
    ],
  },
  {
    id: "aisyah-ahmad",
    name: "Aisyah Ahmad",
    home: "desk2",
    lines: [
      ["Kerning this headline…", "info"],
      ["More whitespace, more calm.", "info"],
      ["That teal is perfect.", "good"],
      ["Logo v7_final_final.", "info"],
      ["Mood board done.", "good"],
    ],
  },
  {
    id: "clara-chong",
    name: "Clara Chong",
    home: "m1",
    lines: [
      ['"Book now" or "Book today"?', "info"],
      ["No superlatives, MOH rules.", "info"],
      ["Plain English wins.", "good"],
      ["Fixing the doctor bio.", "info"],
      ["Headline, take twelve.", "info"],
    ],
  },
  {
    id: "naveen-nair",
    name: "Naveen Nair",
    home: "arm1",
    lines: [
      ["Rankings up three spots!", "good"],
      ["Checking Search Console…", "info"],
      ["Local pack, here we come.", "info"],
      ["Fixing schema markup.", "info"],
      ["AI Overview cited us!", "good"],
    ],
  },
];
const HOME_SPOTS = new Set(STAFF.map((p) => p.home));

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const between = ([lo, hi]: readonly [number, number]) => lo + Math.random() * (hi - lo);

/* ─── Agents ───────────────────────────────────────────────────────────────── */

type Agent = {
  index: number;
  person: Person;
  image: HTMLImageElement;
  x: number;
  y: number;
  facing: 1 | -1;
  pose: "sit" | "stand";
  /** Remaining waypoints; empty once arrived. */
  path: Pt[];
  walkedMs: number;
  /** The place they are at, or heading to. */
  spot: Spot;
  arrived: boolean;
  /** Clock time to move on. */
  until: number;
  /** Who they went to see, and who they are talking to. */
  visiting: number | null;
  talkingTo: number | null;
  talkUntil: number;
};

/** Office artwork with the five characters going about their day. `paused` is controlled by the parent. */
export function GameOffice({ paused, className }: { paused: boolean; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubbleRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pausedRef = useRef(paused);
  const syncRef = useRef<() => void>(() => {});

  useEffect(() => {
    pausedRef.current = paused;
    syncRef.current();
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    /** Device pixels per room unit, and CSS pixels per room unit. */
    let k = 0;
    let cssK = 0;
    let cssW = 0;
    let frame = 0;
    let clock = 0; // animation time (ms): stops while paused or off-screen
    let previous: number | null = null;
    let visible = false;

    /* Everyone starts in their own seat. */
    const agents: Agent[] = STAFF.map((person, index) => {
      const image = new window.Image();
      image.decoding = "async";
      image.src = `${SPRITE_BASE}/${person.id}.png`;
      const home = SPOT[person.home];
      return {
        index,
        person,
        image,
        x: home.x,
        y: home.y,
        facing: home.facing,
        pose: home.pose,
        path: [],
        walkedMs: 0,
        spot: home,
        arrived: true,
        until: (person.motto ? 5000 : 1500 + index * 1600) + Math.random() * 1500,
        visiting: null,
        talkingTo: null,
        talkUntil: 0,
      };
    });
    const claims = new Map<string, number>(); // non-home spots in use
    let standupAt = 16000;

    /* ── Speech ── */
    type Speech = { until: number; width: number; height: number };
    const speech = new Map<number, Speech>();
    const saidAt = new Map<number, number>();
    const lastLine = new Map<number, string>();
    const queue: { index: number; text: string; kind: BubbleKind; at: number }[] = [];
    let nextChatterAt = 1500;

    function showText(index: number, text: string, kind: BubbleKind, until: number) {
      const el = bubbleRefs.current[index];
      if (!el) return;
      el.textContent = text;
      el.dataset.kind = kind;
      el.hidden = false;
      speech.set(index, { until, width: el.offsetWidth, height: el.offsetHeight });
    }

    /** Narrow offices have room for the motto plus one more bubble; wider ones for two. */
    const maxOpen = () => (cssW < 400 ? 1 : 2);

    function say(index: number, text: string, kind: BubbleKind) {
      if (STAFF[index].motto) return;
      // Make room: the oldest line gives way so the office never gets crowded.
      for (;;) {
        const open = [...speech].filter(([i, b]) => i !== index && b.until !== Infinity);
        if (open.length < maxOpen()) break;
        hush(open.reduce((oldest, item) => (item[1].until < oldest[1].until ? item : oldest))[0]);
      }
      showText(index, text, kind, clock + BUBBLE_MS);
      saidAt.set(index, clock);
      lastLine.set(index, text);
    }

    function hush(index: number) {
      const el = bubbleRefs.current[index];
      if (el) el.hidden = true;
      speech.delete(index);
    }

    // Mottos stay up for good.
    STAFF.forEach((person, index) => {
      if (person.motto) showText(index, person.motto, "info", Infinity);
    });

    /* ── Movement and plans ── */
    const isFree = (spot: Spot) => !HOME_SPOTS.has(spot.id) && !claims.has(spot.id);

    function goTo(a: Agent, spot: Spot) {
      if (claims.get(a.spot.id) === a.index) claims.delete(a.spot.id);
      if (!HOME_SPOTS.has(spot.id)) claims.set(spot.id, a.index);
      // Step out to the walkway, follow it, then step into the new place.
      const route = ROUTES[a.spot.node][spot.node].map((n) => NODES[n]);
      a.path = [...route, [spot.x, spot.y]];
      a.spot = spot;
      a.arrived = false;
      a.pose = "stand";
      a.talkingTo = null;
    }

    function talk(a: Agent, b: Agent, zone: Zone) {
      const lines = DIALOGUE[zone];
      if (!lines) return;
      // Roger only ever says his motto, so the other person opens.
      const [first, second] = a.person.motto ? [b, a] : [a, b];
      if (first.person.motto) return;
      const [opening, reply] = pick(lines);
      say(first.index, opening, "info");
      if (!second.person.motto) {
        queue.push({ index: second.index, text: reply, kind: "info", at: clock + REPLY_DELAY_MS });
      }
      const end = clock + REPLY_DELAY_MS + BUBBLE_MS;
      for (const [me, them] of [[a, b], [b, a]] as const) {
        me.talkingTo = them.index;
        me.talkUntil = end;
        me.until = Math.max(me.until, end + 600);
      }
    }

    function arrive(a: Agent) {
      const spot = a.spot;
      a.arrived = true;
      a.x = spot.x;
      a.y = spot.y;
      a.pose = spot.pose;
      a.facing = spot.facing;
      a.walkedMs = 0;
      const atHome = spot.id === a.person.home;
      a.until = clock + between(DWELL[atHome ? "home" : spot.zone]);

      if (spot.zone === "visit") {
        const host = a.visiting === null ? null : agents[a.visiting];
        if (host && host.arrived && host.spot.id === host.person.home && host.talkUntil < clock) talk(a, host, "visit");
        return;
      }
      if (atHome && spot.zone !== "meet") return;
      // Anyone already settled in the same area? Strike up a conversation.
      const mate = agents.find(
        (o) => o !== a && o.arrived && o.spot.zone === spot.zone && o.talkUntil < clock && !o.person.motto
      );
      if (mate) talk(a, mate, spot.zone);
    }

    function planOuting(a: Agent) {
      let roll = Math.random() * OUTINGS.reduce((sum, [, w]) => sum + w, 0);
      for (const [zone, weight] of OUTINGS) {
        roll -= weight;
        if (roll > 0) continue;
        if (zone === "visit") {
          const hosts = agents.filter(
            (o) => o !== a && o.arrived && o.spot.id === o.person.home && VISIT_FOR[o.person.home] &&
              isFree(SPOT[VISIT_FOR[o.person.home]])
          );
          if (!hosts.length) break;
          const host = pick(hosts);
          a.visiting = host.index;
          goTo(a, SPOT[VISIT_FOR[host.person.home]]);
          // The host stays put until the visitor has arrived and had their chat.
          let distance = 0;
          a.path.reduce<Pt>((from, to) => {
            distance += Math.hypot(to[0] - from[0], to[1] - from[1]);
            return to;
          }, [a.x, a.y]);
          host.until = Math.max(host.until, clock + (distance / WALK_SPEED) * 1000 + 4000);
          return;
        }
        const free = SPOTS.filter((s) => s.zone === zone && isFree(s));
        if (!free.length) break;
        a.visiting = null;
        goTo(a, pick(free));
        return;
      }
      a.until = clock + 2500; // nowhere free right now; try again shortly
    }

    /** Every so often Roger calls a stand-up at the meeting table. */
    function callStandup() {
      standupAt = clock + between([40000, 55000]);
      const seats = SPOTS.filter((s) => s.zone === "meet" && isFree(s));
      const free = agents.filter(
        (a) => a.arrived && a.spot.id === a.person.home && a.talkUntil < clock && a.spot.zone !== "meet" &&
          !agents.some((o) => o.visiting === a.index)
      );
      const roger = free.find((a) => a.person.motto);
      const others = free.filter((a) => a !== roger).sort(() => Math.random() - 0.5);
      const team = [...(roger ? [roger] : []), ...others].slice(0, Math.min(3, seats.length));
      team.forEach((a, i) => {
        a.visiting = null;
        goTo(a, seats[i]);
      });
    }

    function update(dt: number) {
      if (clock >= standupAt) callStandup();
      for (const a of agents) {
        if (!a.arrived) {
          let budget = (WALK_SPEED * dt) / 1000;
          a.walkedMs += dt;
          while (budget > 0 && a.path.length) {
            const [tx, ty] = a.path[0];
            const dx = tx - a.x;
            const dy = ty - a.y;
            const len = Math.hypot(dx, dy);
            if (Math.abs(dx) > 0.5) a.facing = dx < 0 ? -1 : 1;
            if (len <= budget) {
              a.x = tx;
              a.y = ty;
              budget -= len;
              a.path.shift();
            } else {
              a.x += (dx / len) * budget;
              a.y += (dy / len) * budget;
              budget = 0;
            }
          }
          if (!a.path.length) arrive(a);
          continue;
        }
        if (clock < a.until || clock < a.talkUntil) continue;
        if (a.spot.id !== a.person.home) {
          a.visiting = null;
          goTo(a, SPOT[a.person.home]);
        } else {
          planOuting(a);
        }
      }
    }

    /* ── Chatter ── */
    function soloLine(a: Agent): Line | null {
      const own = a.person.lines ?? [];
      const place = a.arrived && a.spot.id !== a.person.home ? PLACE_LINES[a.spot.zone] : undefined;
      const pool = [...(place ?? own), ...AGENCY_LINES].filter(([t]) => t !== lastLine.get(a.index));
      return pool.length ? pick(pool) : null;
    }

    function chatter() {
      for (const item of queue.splice(0)) {
        if (item.at > clock) queue.push(item);
        else say(item.index, item.text, item.kind);
      }
      for (const [index, bubble] of speech) if (bubble.until <= clock) hush(index);
      if (clock < nextChatterAt) return;
      nextChatterAt = clock + between(CHATTER_GAP_MS);

      // Solo lines wait for free room, and never cut into a conversation.
      if (queue.length || [...speech.values()].filter((b) => b.until !== Infinity).length >= maxOpen()) return;
      const candidates = agents.filter(
        (a) => !a.person.motto && !speech.has(a.index) && a.talkUntil < clock &&
          clock - (saidAt.get(a.index) ?? -Infinity) >= QUIET_AFTER_MS
      );
      if (!candidates.length) return;
      const chosen = pick(candidates);
      const line = soloLine(chosen);
      if (line) say(chosen.index, line[0], line[1]);
    }

    /* ── Drawing ── */
    /** Bubble anchor (room units): 2 sprite pixels below the top of the head, as in the game. */
    const headTop = (a: Agent) => a.y - ((a.pose === "sit" ? 22 : 27) - 2) * SPRITE_SCALE;

    function faceFor(a: Agent): 1 | -1 {
      if (a.arrived && a.talkingTo !== null && a.talkUntil > clock) {
        const dx = agents[a.talkingTo].x - a.x;
        if (Math.abs(dx) > 2) return dx < 0 ? -1 : 1;
      }
      return a.facing;
    }

    function drawAgent(a: Agent) {
      if (!ctx || !a.image.complete || !a.image.naturalWidth) return;
      const u = SPRITE_SCALE * k; // device pixels per sprite pixel
      // Snap every edge to whole device pixels so the art stays crisp at any size.
      const px = (n: number) => Math.round(n * u);
      const walking = !a.arrived && !pausedRef.current;
      const step = walking ? Math.floor(a.walkedMs / STEP_MS) % 4 : 0;

      ctx.save();
      ctx.translate(Math.round(a.x * k), Math.round(a.y * k));
      ctx.imageSmoothingEnabled = false;

      if (a.pose === "sit") {
        // Seated: the body rests on the seat; the feet are tucked out of sight.
        ctx.scale(faceFor(a), 1);
        ctx.drawImage(a.image, 0, 0, 22, 22, px(-11), px(-22), px(11) - px(-11), px(0) - px(-22));
        ctx.restore();
        return;
      }

      ctx.fillStyle = "rgba(3, 30, 39, 0.36)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5 * u, 1.25 * u, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(faceFor(a), 1);
      const bob = walking && step % 2 === 0 ? px(1) : 0;
      const stride = walking ? [0, 1, 0, -1][step] : 0;
      // Upper body stays intact; the feet alternate using the sprite's lower rows.
      ctx.drawImage(a.image, 0, 0, 22, 22, px(-11), px(-27) - bob, px(11) - px(-11), px(-5) - px(-27));
      const leftLift = stride === 1 ? px(1) : 0;
      const rightLift = stride === -1 ? px(1) : 0;
      ctx.drawImage(
        a.image, 0, 22, 11, 5,
        px(-11 - stride), px(-5) - bob - leftLift, px(-stride) - px(-11 - stride), px(0) - px(-5)
      );
      ctx.drawImage(
        a.image, 11, 22, 11, 5,
        px(stride), px(-5) - bob - rightLift, px(11 + stride) - px(stride), px(0) - px(-5)
      );
      ctx.restore();
    }

    function placeBubbles() {
      type Box = { left: number; right: number; top: number; bottom: number };
      const placed: Box[] = [];
      // Front-most people keep their spot; a colliding bubble further back is
      // lifted above the one in the way, so bubbles never overlap.
      const speaking = agents.filter((a) => speech.has(a.index)).sort((a, b) => b.y - a.y);
      for (const a of speaking) {
        const bubble = speech.get(a.index)!;
        const el = bubbleRefs.current[a.index];
        if (!el) continue;
        const half = bubble.width / 2;
        // Keep the whole bubble inside the office artwork horizontally.
        const x = Math.min(Math.max(a.x * cssK, half), Math.max(half, cssW - half));
        let bottom = headTop(a) * cssK;
        const box = () => ({ left: x - half, right: x + half, top: bottom - bubble.height, bottom });
        for (let guard = 0; guard < placed.length; guard++) {
          const b = box();
          const hit = placed.find(
            (o) => b.left < o.right + 4 && b.right > o.left - 4 && b.top < o.bottom + 3 && b.bottom > o.top - 3
          );
          if (!hit) break;
          bottom = hit.top - 3;
        }
        placed.push(box());
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(bottom)}px) translate(-50%, -100%)`;
        el.style.zIndex = String(Math.round(a.y));
      }
    }

    function draw() {
      if (!ctx || !canvas || k === 0) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      [...agents].sort((a, b) => a.y - b.y).forEach(drawAgent);
      placeBubbles();
    }

    /* ── Loop ── */
    function tick(now: number) {
      const dt = previous === null ? 0 : Math.min(now - previous, 50);
      previous = now;
      clock += dt;
      update(dt);
      chatter();
      draw();
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = null;
      draw();
      if (!pausedRef.current && visible && !document.hidden) {
        frame = requestAnimationFrame(tick);
      }
    }
    syncRef.current = sync;

    function resize() {
      if (!canvas) return;
      const { width, height } = canvas.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      k = canvas.width / ROOM_W;
      cssW = width;
      cssK = width / ROOM_W;
      // Bubble text scales with the office, so re-measure open bubbles.
      for (const [index, bubble] of speech) {
        const el = bubbleRefs.current[index];
        if (el) {
          bubble.width = el.offsetWidth;
          bubble.height = el.offsetHeight;
        }
      }
      draw();
    }

    const onImageLoad = () => draw();
    agents.forEach((a) => a.image.addEventListener("load", onImageLoad));
    document.addEventListener("visibilitychange", sync);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    intersectionObserver.observe(canvas);

    resize();
    sync();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
      agents.forEach((a) => a.image.removeEventListener("load", onImageLoad));
      syncRef.current = () => {};
    };
  }, []);

  return (
    <figure className={cn("relative m-0 aspect-[1124/776] w-full [container-type:inline-size]", className)}>
      {/* Unoptimised on purpose: resampling would blur the pixel art. The PNG is
          served as-is and lazy-loaded; width/height reserve the space. */}
      <Image
        src="/cg-game/office.png"
        alt="Clinic Genie’s starter office with five team members"
        width={ROOM_W}
        height={ROOM_H}
        unoptimized
        loading="lazy"
        className="block h-auto w-full [image-rendering:pixelated]"
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      {/* Speech bubbles: the game's `.bub` style, positioned over each character. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {STAFF.map((person, index) => (
          <div
            key={person.id}
            ref={(el) => {
              bubbleRefs.current[index] = el;
            }}
            hidden
            data-kind="info"
            className={cn(
              "absolute left-0 top-0 whitespace-nowrap rounded-[6px] border-2 border-[#0A1E24] bg-white px-[0.67em] py-[0.17em]",
              "font-sans text-[clamp(10px,2.5cqw,12px)] font-bold leading-[1.35] text-[#0B6672] shadow-[0_2px_0_#0A1E24]",
              "data-[kind=good]:bg-[#E4FAF3] data-[kind=money]:bg-[#FFF4CC] data-[kind=money]:text-[#6B4E00]"
            )}
          />
        ))}
      </div>
    </figure>
  );
}
