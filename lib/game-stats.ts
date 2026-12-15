/** Live numbers from Clinic Genie: The Game, shown in the homepage teaser. */
export type GameStats = {
  /** How many games were started, ready to display (e.g. "1,284" + "Genies"). `null` until someone has played. */
  played: { count: string; noun: "Genie" | "Genies" } | null;
  /** The current leaderboard leader, with the score ready to display (e.g. "$48.2M"). */
  top: { name: string; score: string | null } | null;
};

/** Shown on localhost only, so the teaser can be previewed before anyone has played. */
const PREVIEW: Required<{ [K in keyof GameStats]: NonNullable<GameStats[K]> }> = {
  played: { count: "0", noun: "Genies" },
  top: { name: "XXX", score: null },
};
const IS_LOCAL = process.env.NODE_ENV === "development";

const STATS_URL = process.env.GAME_STATS_URL ?? "https://clinic-genie-stimulation.vercel.app/api/plays";
const TIMEOUT_MS = 3000;

/** 48_200_000 → "$48.2M". */
function compactMoney(value: number): string {
  const units = [[1e3, "K"], [1e6, "M"], [1e9, "B"], [1e12, "T"]] as const;
  let text = `$${Math.round(value)}`;
  for (const [unit, suffix] of units) {
    const scaled = value / unit;
    // 999,950 would round to "1000K", so the next unit up takes anything from 999.5 ("$1M").
    if (scaled < 0.9995) break;
    text = `$${Number(scaled.toFixed(scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2))}${suffix}`;
  }
  return text;
}

/**
 * Reads the play count and top score from the game. Returns `null` if the game can't be reached.
 * On localhost, anything missing is filled with the preview values ("0 Genies", "XXX").
 */
export async function getGameStats(): Promise<GameStats | null> {
  const live = await fetchGameStats();
  if (!IS_LOCAL) return live;
  return { played: live?.played ?? PREVIEW.played, top: live?.top ?? PREVIEW.top };
}

async function fetchGameStats(): Promise<GameStats | null> {
  try {
    const response = await fetch(STATS_URL, {
      next: { revalidate: 60 },
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (typeof data !== "object" || data === null) return null;
    const { plays, top } = data as { plays?: unknown; top?: { name?: unknown; score?: unknown } | null };

    const count = typeof plays === "number" && Number.isFinite(plays) ? Math.floor(plays) : 0;
    const name = typeof top?.name === "string" ? top.name.trim().slice(0, 20) : "";
    const score = typeof top?.score === "number" && Number.isFinite(top.score) ? top.score : null;

    return {
      played: count > 0 ? { count: count.toLocaleString("en-US"), noun: count === 1 ? "Genie" : "Genies" } : null,
      top: name && score !== null && score >= 0 ? { name, score: compactMoney(score) } : null,
    };
  } catch {
    return null;
  }
}
