import { Snowflake } from "lucide-react";

import { Countdown } from "@/components/countdown";
import { RequestForm } from "@/components/request-form";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:py-16">
      <header className="mb-8 space-y-3 text-center">
        <div className="flex items-center justify-center gap-2 text-primary">
          <Snowflake className="size-5" />
          <span className="text-xs font-medium tracking-[0.2em] uppercase">
            Christmas Carol Service
          </span>
        </div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
          Which carols should we sing?
        </h1>
        <p className="mx-auto max-w-lg text-sm text-muted-foreground sm:text-base">
          Have your say in the setlist. Pick from the suggestions as you type, or
          add something new — then we&apos;ll count up the most requested songs.
        </p>
      </header>

      <Countdown />

      <RequestForm />
    </main>
  );
}
