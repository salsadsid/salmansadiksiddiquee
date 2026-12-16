"use client";

import type { PipelineStage } from "@/lib/data";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";

const EASE = [0.21, 0.47, 0.32, 0.98] as const;
const STEP_MS = 1100;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A steppable pipeline figure: stages on a rail (horizontal from lg up, a
 * vertical timeline below), with a detail panel for the selected stage on
 * desktop and every description inline on mobile. Plays through once when
 * scrolled into view on desktop; any interaction cancels that. Nothing plays
 * by itself when the user prefers reduced motion.
 */
export function PipelineDiagram({
  stages,
  label,
}: {
  stages: PipelineStage[];
  label: string;
}) {
  const reduced = useReducedMotion();
  const haloId = useId();
  const ref = useRef<HTMLElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(ref, { once: true, amount: 0.6 });

  const [active, setActive] = useState(0);
  const [interacted, setInteracted] = useState(false);

  const last = stages.length - 1;
  // The model legend, filled markers and panel tag only apply to pipelines
  // that say which stages call a model.
  const showsModel = stages.some((s) => s.usesModel !== undefined);

  useEffect(() => {
    if (!inView || reduced || interacted || active >= last) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    const timer = setTimeout(() => setActive((a) => a + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [inView, reduced, interacted, active, last]);

  const select = (i: number) => {
    setInteracted(true);
    setActive(i);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLOListElement>) => {
    const target =
      e.key === "ArrowRight"
        ? Math.min(active + 1, last)
        : e.key === "ArrowLeft"
          ? Math.max(active - 1, 0)
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (target === null) return;
    e.preventDefault();
    select(target);
    buttons.current[target]?.focus();
  };

  const current = stages[active];
  const move = { duration: reduced ? 0 : 0.45, ease: EASE };

  return (
    <figure
      ref={ref}
      className="relative mt-6 rounded-lg border border-border bg-card/50"
    >
      {/* Corner ticks */}
      <span aria-hidden className="absolute -top-px -left-px h-3 w-3 border-t border-l border-primary" />
      <span aria-hidden className="absolute -bottom-px -right-px h-3 w-3 border-b border-r border-primary" />

      <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border px-5 pt-4 pb-3">
        <span className="eyebrow">{label}</span>
        {showsModel && (
          <span className="flex items-center gap-4 font-mono text-[0.6875rem] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-2 w-2 rounded-full bg-primary" />
              calls a model
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-2 w-2 rounded-full border border-muted-foreground/70" />
              no model call
            </span>
          </span>
        )}
      </figcaption>

      <ol
        onKeyDown={onKeyDown}
        style={{ "--cols": stages.length } as CSSProperties}
        className="grid grid-cols-1 px-5 pt-6 pb-1 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] lg:pb-6"
      >
        {stages.map((stage, i) => {
          const isActive = i === active;
          return (
            <li key={stage.label} className="relative pl-8 pb-6 lg:pl-0 lg:pb-0">
              {/* Rail: vertical below lg, horizontal from lg up */}
              {i < last && (
                <>
                  <span
                    aria-hidden
                    className="absolute left-[5px] top-[15px] -bottom-1 w-px bg-border lg:left-0 lg:right-0 lg:top-[5px] lg:bottom-auto lg:h-px lg:w-auto"
                  />
                  <motion.span
                    aria-hidden
                    initial={false}
                    animate={{ scaleX: i < active ? 1 : 0 }}
                    transition={move}
                    className="absolute left-0 right-0 top-[5px] hidden h-px origin-left bg-primary lg:block"
                  />
                </>
              )}

              <button
                type="button"
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                onClick={() => select(i)}
                aria-current={isActive ? "step" : undefined}
                className="group relative -ml-8 block w-[calc(100%+2rem)] cursor-pointer pl-8 text-left outline-none lg:ml-0 lg:w-full lg:pl-0 lg:pr-3 lg:pt-7"
              >
                <span
                  aria-hidden
                  className={`absolute left-0 top-1 h-[11px] w-[11px] rounded-full border lg:top-0 ${
                    stage.usesModel
                      ? "border-primary bg-primary"
                      : "border-muted-foreground/70 bg-background"
                  }`}
                >
                  {isActive &&
                    (reduced ? (
                      <span className="absolute -inset-[5px] rounded-full border border-primary/70" />
                    ) : (
                      <motion.span
                        layoutId={haloId}
                        transition={move}
                        className="absolute -inset-[5px] rounded-full border border-primary/70"
                      />
                    ))}
                </span>

                <span className="block font-mono text-[0.6875rem] tabular-nums text-muted-foreground">
                  {pad(i + 1)}
                </span>
                <span
                  className={`mt-0.5 block text-sm font-medium tracking-tight decoration-primary decoration-2 underline-offset-4 transition-colors group-hover:text-primary group-focus-visible:text-primary group-focus-visible:underline ${
                    isActive ? "text-foreground" : "text-foreground lg:text-foreground/60"
                  }`}
                >
                  {stage.label}
                </span>
                {stage.chips && (
                  <span className="mt-2 block space-y-0.5 border-l border-primary/50 pl-2 lg:-mr-3">
                    {stage.chips.map((chip) => (
                      <span
                        key={chip}
                        className="block font-mono text-[0.625rem] leading-snug text-muted-foreground"
                      >
                        {chip}
                      </span>
                    ))}
                  </span>
                )}
              </button>

              {/* Below lg every description is shown inline */}
              <p className="mt-2 text-sm leading-relaxed text-foreground/85 lg:hidden">
                {stage.detail}
              </p>
            </li>
          );
        })}
      </ol>

      {/* Detail panel for the selected stage, lg and up */}
      <div
        aria-live={interacted ? "polite" : "off"}
        className="hidden min-h-[7.5rem] grid-cols-[4.5rem_1fr] gap-x-6 border-t border-border px-5 py-5 lg:grid"
      >
        <span className="pt-0.5 font-mono text-xs tabular-nums text-primary">
          {pad(active + 1)} / {pad(stages.length)}
        </span>
        <motion.div
          key={active}
          initial={reduced || (active === 0 && !interacted) ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
        >
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[0.9375rem] font-semibold tracking-tight">
              {current.label}
            </span>
            {showsModel && (
              <span className="font-mono text-[0.6875rem] text-muted-foreground">
                {current.usesModel ? "calls a model" : "no model call"}
              </span>
            )}
          </p>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-foreground/85">
            {current.detail}
          </p>
        </motion.div>
      </div>
    </figure>
  );
}
