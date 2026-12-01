"use client";

import { useEffect, useRef, useState } from "react";
import { Music, Search, ThumbsUp } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Suggestion = {
  id: string;
  title: string;
  artist: string | null;
  count: number;
};

type SongFieldProps = {
  index: number;
  required?: boolean;
};

export function SongField({ index, required = false }: SongFieldProps) {
  const [title, setTitle] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Debounced autocomplete lookup against already-suggested songs.
  useEffect(() => {
    const query = title.trim();
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      if (query.length < 2) {
        setSuggestions([]);
        setOpen(false);
        return;
      }
      try {
        const response = await fetch(
          `/api/songs?q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        if (!response.ok) return;
        const data = (await response.json()) as { results: Suggestion[] };
        setSuggestions(data.results);
        setOpen(data.results.length > 0);
      } catch {
        // Request aborted or failed — leave suggestions untouched.
      }
    }, 180);

    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [title]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative space-y-2 rounded-xl border border-border/70 bg-muted/30 p-3"
    >
      <div className="flex items-center gap-2">
        <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[0.7rem] font-semibold text-primary">
          {index + 1}
        </span>
        <Label htmlFor={`songTitle-${index}`} className="text-sm">
          {required ? "Song" : "Another song"}
        </Label>
        {required ? (
          <Badge variant="secondary" className="ml-auto text-[0.65rem]">
            required
          </Badge>
        ) : (
          <span className="ml-auto text-xs text-muted-foreground">optional</span>
        )}
      </div>

      <div className="relative">
        <Music className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={`songTitle-${index}`}
          name="songTitle"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onFocus={() => setOpen(suggestions.length > 0)}
          placeholder="e.g. Silent Night"
          autoComplete="off"
          className="pl-8"
        />

        {open && (
          <ul className="absolute top-full left-0 z-30 mt-1 w-full overflow-hidden rounded-lg bg-popover py-1 text-sm shadow-md ring-1 ring-foreground/10">
            {suggestions.map((suggestion) => (
              <li key={suggestion.id}>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setTitle(suggestion.title);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 px-2.5 py-1.5 text-left",
                    "hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  <Search className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="flex-1 truncate">
                    {suggestion.title}
                    {suggestion.artist ? (
                      <span className="text-muted-foreground">
                        {" "}
                        · {suggestion.artist}
                      </span>
                    ) : null}
                  </span>
                  <Badge variant="outline" className="gap-1 text-[0.65rem]">
                    <ThumbsUp className="size-2.5" />
                    {suggestion.count}
                  </Badge>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Already listed? Pick it from the dropdown to add your vote instead of
        creating a duplicate.
      </p>

      <div className="grid gap-2 sm:grid-cols-2">
        <Input
          name="songArtist"
          placeholder="Artist / version (optional)"
          autoComplete="off"
        />
        <Input
          name="songLink"
          type="url"
          inputMode="url"
          placeholder="Link to the song (optional)"
          autoComplete="off"
        />
      </div>
    </div>
  );
}
