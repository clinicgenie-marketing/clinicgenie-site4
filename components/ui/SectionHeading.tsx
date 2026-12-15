import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Kicker } from "./Kicker";
import { Reveal } from "./Reveal";

function renderHighlight(
  title: string,
  highlight?: string,
  highlightClassName = "genie-text"
) {
  if (!highlight || !title.includes(highlight)) return title;
  const [before, ...rest] = title.split(highlight);
  const after = rest.join(highlight);
  return (
    <>
      {before}
      <span className={highlightClassName}>{highlight}</span>
      {after}
    </>
  );
}

const SIZE: Record<string, string> = {
  h1: "text-h1 font-display",
  h2: "text-h2 font-display",
  h3: "text-h3 font-display",
};

export function SectionHeading({
  kicker,
  title,
  highlight,
  highlightClassName,
  subtitle,
  description,
  align = "left",
  mobileAlign,
  tone = "dark",
  as = "h2",
  className,
  titleClassName,
  subtitleClassName,
  kickerClassName,
}: {
  kicker?: string;
  title: ReactNode;
  highlight?: string;
  highlightClassName?: string;
  subtitle?: string;
  description?: string;
  align?: "left" | "center";
  mobileAlign?: "left" | "center";
  tone?: "dark" | "light";
  as?: "h1" | "h2" | "h3";
  className?: string;
  titleClassName?: string;
  subtitleClassName?: string;
  kickerClassName?: string;
}) {
  const Tag = as;
  const titleContent =
    typeof title === "string"
      ? renderHighlight(title, highlight, highlightClassName)
      : title;
  const hasSubheading = Boolean(subtitle && description);
  const bodyText = description ?? subtitle;
  const resolvedMobileAlign = mobileAlign ?? align;
  const desktopCentered = align === "center";
  const mobileCentered = resolvedMobileAlign === "center";
  const centerAll = desktopCentered && mobileCentered;
  const centerDesktopLeftMobile = desktopCentered && !mobileCentered;
  const leftDesktopCenterMobile = !desktopCentered && mobileCentered;

  return (
    <div
      className={cn(
        "flex flex-col",
        centerAll && "items-center text-center",
        centerDesktopLeftMobile && "items-start text-left lg:items-center lg:text-center",
        leftDesktopCenterMobile && "max-lg:items-center max-lg:text-center lg:items-start lg:text-left",
        className
      )}
    >
      {kicker && (
        <Reveal variant="up">
          <Kicker tone={tone} className={kickerClassName}>
            {kicker}
          </Kicker>
        </Reveal>
      )}
      <Reveal variant="up" delay={0.05} className={kicker ? "mt-2" : undefined}>
        <Tag
          className={cn(
            SIZE[as],
            "whitespace-pre-line text-balance",
            tone === "dark" ? "text-onDark" : "text-ink-900",
            centerAll && "mx-auto max-w-5xl",
            centerDesktopLeftMobile && "max-w-5xl max-lg:mx-0 lg:mx-auto",
            leftDesktopCenterMobile && "max-lg:mx-auto lg:mx-0",
            titleClassName
          )}
        >
          {titleContent}
        </Tag>
      </Reveal>
      {hasSubheading && (
        <Reveal variant="up" delay={0.1} className="mt-4">
          <p
            className={cn(
              "font-display text-body font-normal text-pretty max-w-sm sm:max-w-[min(75%,70ch)] lg:text-h6 xl:text-subtitle",
              tone === "dark" ? "text-onDark-muted" : "text-ink-700",
              centerAll && "mx-auto",
              centerDesktopLeftMobile && "max-lg:mx-0 lg:mx-auto",
              leftDesktopCenterMobile && "max-lg:mx-auto lg:mx-0"
            )}
          >
            {subtitle}
          </p>
        </Reveal>
      )}
      {bodyText && (
        <Reveal variant="up" delay={hasSubheading ? 0.14 : 0.12} className="mt-4">
          <p
            className={cn(
              "desc-p1",
              as === "h1" ? "text-body" : "text-body lg:text-lead",
              tone === "dark" ? "text-onDark-muted" : "text-ink-700",
              centerAll && "mx-auto",
              centerDesktopLeftMobile && "max-lg:mx-0 lg:mx-auto",
              leftDesktopCenterMobile && "max-lg:mx-auto lg:mx-0",
              subtitleClassName ??
                "max-w-full sm:max-w-[min(75%,70ch)] whitespace-pre-line text-pretty"
            )}
          >
            {bodyText}
          </p>
        </Reveal>
      )}
    </div>
  );
}
