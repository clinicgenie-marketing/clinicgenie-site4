"use client";

import { useEffect, useState } from "react";
import { Pause, Play, Trophy, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { LandingKicker } from "@/components/home/landing/LandingLayout";
import { GameOffice } from "@/components/home/landing/GameOffice";
import type { GameStats } from "@/lib/game-stats";

const GAME_URL = "https://clinic-genie-stimulation.vercel.app/";

const STAT_PILL =
  "inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-sm text-[#C9E4EA]";

/** Homepage teaser for Clinic Genie: The Game. `stats` come from the game; each number hides until it exists. */
export function GameTeaser({ stats }: { stats?: GameStats | null }) {
  // `null` until mounted, so reduced-motion users never see an animated first frame.
  const [paused, setPaused] = useState<boolean | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPaused(reduced.matches);
    const onChange = (event: MediaQueryListEvent) => setPaused(event.matches);
    reduced.addEventListener("change", onChange);
    return () => reduced.removeEventListener("change", onChange);
  }, []);

  const isPaused = paused !== false;
  const motionLabel = isPaused ? "Play character animation" : "Pause character animation";

  return (
    <section
      aria-labelledby="game-teaser-title"
      className={cn(
        "grid items-center gap-6 overflow-hidden rounded-lg border border-cg-teal-60 p-6 text-white shadow-card sm:p-10",
        "bg-[radial-gradient(ellipse_at_77%_53%,#0B4652,#062D36_62%)]",
        // Mobile: copy → office → CTA. Desktop: copy and CTA left, office right.
        "grid-cols-[minmax(0,1fr)] [grid-template-areas:'intro''office''actions']",
        "lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:gap-x-12 lg:gap-y-8",
        "lg:[grid-template-areas:'intro_office''actions_office']",
        "lg:rounded-xl lg:p-14"
      )}
    >
      <header className="flex flex-col gap-4 [grid-area:intro] lg:self-end">
        <LandingKicker light align="left">
          Clinic Genie: The Game
        </LandingKicker>
        <h2 id="game-teaser-title" className="font-display text-h1 text-balance text-white">
          <span className="block">Think you could manage a</span>{" "}
          <span className="block text-genie">clinical marketing agency?</span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-lead text-pretty text-[#C9E4EA]">$20,000 startup. You manage.</p>
          {stats?.played ? (
            <p className={STAT_PILL}>
              <Users className="h-3.5 w-3.5 text-genie" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-white">{stats.played.count}</strong> {stats.played.noun}
              </span>
            </p>
          ) : null}
          {stats?.top ? (
            <p className={STAT_PILL}>
              <Trophy className="h-3.5 w-3.5 shrink-0 text-[#FFD66B]" aria-hidden="true" />
              <span className="min-w-0 truncate">
                Leading player: <strong className="font-semibold text-white">{stats.top.name}</strong>
                {stats.top.score ? ` ${stats.top.score}` : null}
              </span>
            </p>
          ) : null}
        </div>
      </header>

      <GameOffice
        paused={isPaused}
        className="mx-auto max-w-[32rem] [grid-area:office] lg:mr-0 lg:max-w-[30rem]"
      />

      <div className="[grid-area:actions] lg:self-start">
        <MagneticButton href={GAME_URL} size="md" ariaLabel="Play the game (opens in a new tab)">
          Play the game <span aria-hidden="true">↗</span>
        </MagneticButton>
      </div>

      {/* Shares the CTA row on small screens (clear of the floor); sits in the
          office's empty bottom-right corner on desktop. */}
      <button
        type="button"
        onClick={() => setPaused(!isPaused)}
        disabled={paused === null}
        aria-label={motionLabel}
        title={motionLabel}
        className={cn(
          "grid h-11 w-11 place-items-center self-center justify-self-end rounded-full border border-white/25 bg-night-900 text-white/90",
          "transition-colors duration-micro hover:bg-night-800 hover:text-white disabled:opacity-60",
          "[grid-area:actions] lg:self-end lg:[grid-area:office]"
        )}
      >
        {isPaused ? (
          <Play className="h-4 w-4 translate-x-px" aria-hidden="true" />
        ) : (
          <Pause className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </section>
  );
}
