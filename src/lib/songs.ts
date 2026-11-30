import { createHash } from "node:crypto";

import { prisma } from "@/lib/prisma";

export const MAX_SONGS = 3;
export const MIN_TITLE_LENGTH = 2;
export const MAX_TITLE_LENGTH = 120;

const RATE_LIMIT_MAX = 6;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

export class ValidationError extends Error {}

export type SongInput = {
  title: string;
  artist?: string | null;
  youtubeUrl?: string | null;
};

export type SubmissionInput = {
  name?: string | null;
  language?: string | null;
  attending?: boolean | null;
  songs: SongInput[];
  ipHash?: string | null;
};

export type SongSummary = {
  id: string;
  title: string;
  artist: string | null;
  youtubeUrl: string | null;
  count: number;
};

/** Lower-cases and strips punctuation so near-duplicate titles collapse together. */
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function hashIp(ip: string): string {
  const salt = process.env.ADMIN_PASSWORD ?? "carol-form";
  return createHash("sha256").update(`${ip}|${salt}`).digest("hex").slice(0, 32);
}

function cleanText(value: string | null | undefined, max: number): string | null {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function cleanYoutube(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;
  // Only keep links that look like a URL; ignore anything else.
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed.slice(0, 300);
}

/** Autocomplete: songs whose normalized title contains the typed text. */
export async function searchSongs(rawQuery: string, limit = 8): Promise<SongSummary[]> {
  const query = normalizeTitle(rawQuery);
  if (query.length < 2) return [];

  const songs = await prisma.song.findMany({
    where: { normTitle: { contains: query } },
    orderBy: [{ count: "desc" }, { title: "asc" }],
    take: limit,
  });

  return songs.map((song) => ({
    id: song.id,
    title: song.title,
    artist: song.artist,
    youtubeUrl: song.youtubeUrl,
    count: song.count,
  }));
}

/** Fresh list for the admin dashboard (never served from cache). */
export async function getAllSongs(): Promise<SongSummary[]> {
  const songs = await prisma.song.findMany({
    orderBy: [{ count: "desc" }, { title: "asc" }],
  });

  return songs.map((song) => ({
    id: song.id,
    title: song.title,
    artist: song.artist,
    youtubeUrl: song.youtubeUrl,
    count: song.count,
  }));
}

export type AdminRequest = {
  id: string;
  name: string | null;
  language: string | null;
  attending: boolean | null;
  createdAt: Date;
  songs: { title: string; artist: string | null; youtubeUrl: string | null }[];
};

export async function getRecentRequests(limit = 25): Promise<AdminRequest[]> {
  const submissions = await prisma.submission.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { requests: { include: { song: true } } },
  });

  return submissions.map((submission) => ({
    id: submission.id,
    name: submission.name,
    language: submission.language,
    attending: submission.attending,
    createdAt: submission.createdAt,
    songs: submission.requests.map((request) => ({
      title: request.song.title,
      artist: request.song.artist,
      youtubeUrl: request.song.youtubeUrl,
    })),
  }));
}

export type Summary = {
  totalSubmissions: number;
  attending: number;
  notAttending: number;
  undecided: number;
  totalRequests: number;
  languages: { language: string; count: number }[];
};

export async function getSummary(): Promise<Summary> {
  const [totalSubmissions, attending, notAttending, totalRequests, grouped] =
    await Promise.all([
      prisma.submission.count(),
      prisma.submission.count({ where: { attending: true } }),
      prisma.submission.count({ where: { attending: false } }),
      prisma.songRequest.count(),
      prisma.submission.groupBy({
        by: ["language"],
        _count: { _all: true },
      }),
    ]);

  const languages = grouped
    .map((row) => ({ language: row.language ?? "Unspecified", count: row._count._all }))
    .sort((a, b) => b.count - a.count);

  return {
    totalSubmissions,
    attending,
    notAttending,
    undecided: totalSubmissions - attending - notAttending,
    totalRequests,
    languages,
  };
}

async function assertNotRateLimited(ipHash: string | null | undefined) {
  if (!ipHash) return;
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const recent = await prisma.submission.count({
    where: { ipHash, createdAt: { gte: since } },
  });
  if (recent >= RATE_LIMIT_MAX) {
    throw new ValidationError(
      "You've sent quite a few requests already. Please try again in a little while.",
    );
  }
}

/** Validates input and writes one submission, upserting (and upvoting) each song. */
export async function createSubmission(input: SubmissionInput) {
  const name = cleanText(input.name, 80);
  const language = cleanText(input.language, 40);

  const seen = new Set<string>();
  const songs: { title: string; normTitle: string; artist: string | null; youtubeUrl: string | null }[] = [];

  for (const song of input.songs) {
    const title = (song.title ?? "").trim();
    const normTitle = normalizeTitle(title);
    if (normTitle.length < MIN_TITLE_LENGTH) continue;
    if (seen.has(normTitle)) continue; // de-duplicate within a single submission
    seen.add(normTitle);
    songs.push({
      title: title.slice(0, MAX_TITLE_LENGTH),
      normTitle,
      artist: cleanText(song.artist, 120),
      youtubeUrl: cleanYoutube(song.youtubeUrl),
    });
    if (songs.length >= MAX_SONGS) break;
  }

  if (songs.length === 0) {
    throw new ValidationError("Please suggest at least one song (two characters or more).");
  }

  await assertNotRateLimited(input.ipHash);

  return prisma.$transaction(async (tx) => {
    const submission = await tx.submission.create({
      data: {
        name,
        language,
        attending: input.attending ?? null,
        ipHash: input.ipHash ?? null,
      },
    });

    for (const song of songs) {
      const saved = await tx.song.upsert({
        where: { normTitle: song.normTitle },
        create: {
          title: song.title,
          normTitle: song.normTitle,
          artist: song.artist,
          youtubeUrl: song.youtubeUrl,
          count: 1,
        },
        update: {
          count: { increment: 1 },
          // Fill in missing details without clobbering what's already there.
          artist: song.artist ?? undefined,
          youtubeUrl: song.youtubeUrl ?? undefined,
        },
      });

      await tx.songRequest.create({
        data: { submissionId: submission.id, songId: saved.id },
      });
    }

    return submission;
  });
}
