"use client";

import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";

// 2 December 2026, 23:59:59 — built from local date parts so it means that
// wall-clock time on the viewer's device (no hard-coded timezone offset).
const DEADLINE_MS = new Date(2026, 11, 3, 11, 59, 59).getTime();
const DEADLINE_LABEL = "2 December 2026, 23:59:59";

type Parts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function split(remainingMs: number): Parts {
  const total = Math.max(0, remainingMs);
  return {
    days: Math.floor(total / 86_400_000),
    hours: Math.floor(total / 3_600_000) % 24,
    minutes: Math.floor(total / 60_000) % 60,
    seconds: Math.floor(total / 1_000) % 60,
  };
}

const UNITS: { key: keyof Parts; label: string }[] = [
  { key: "days", label: "days" },
  { key: "hours", label: "hours" },
  { key: "minutes", label: "minutes" },
  { key: "seconds", label: "seconds" },
];

export function Countdown() {
  // `null` until mounted so the server render matches the first client render.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const kickoff = setTimeout(update, 0);
    const interval = setInterval(update, 1000);
    return () => {
      clearTimeout(kickoff);
      clearInterval(interval);
    };
  }, []);

  const closed = now !== null && now >= DEADLINE_MS;
  const parts = now === null ? null : split(DEADLINE_MS - now);

  return (
    <section className="mb-8 flex flex-col items-center gap-4 rounded-2xl border border-border bg-muted/30 px-4 py-6">
      <div className="flex items-center gap-2 text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
        <CalendarClock className="size-4" />
        {closed ? "Requests are closed" : "Requests close in"}
      </div>

      <div className="flex items-start gap-1.5 sm:gap-2.5">
        {UNITS.map((unit, index) => (
          <div key={unit.key} className="flex items-start gap-1.5 sm:gap-2.5">
            {index > 0 ? <Colon /> : null}
            <FlipUnit value={parts ? parts[unit.key] : null} label={unit.label} />
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        {closed
          ? `The deadline was ${DEADLINE_LABEL}.`
          : `Deadline: ${DEADLINE_LABEL}`}
      </p>
    </section>
  );
}

function Colon() {
  return (
    <span className="flip-sep font-heading text-2xl font-semibold text-muted-foreground">
      :
    </span>
  );
}

function FlipUnit({
  value,
  label,
}: {
  value: number | null;
  label: string;
}) {
  const text =
    value === null ? "--" : String(Math.max(0, value)).padStart(2, "0");

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flip-row">
        {text.split("").map((digit, index) => (
          <span key={index} className="flip-card-shell">
            {/* Changing the key remounts the card and replays the flip. */}
            <span key={digit} className="flip-card">
              {digit}
            </span>
          </span>
        ))}
      </div>
      <span className="text-[0.6rem] font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </span>
    </div>
  );
}
