"use server";

import { headers } from "next/headers";

import { createSubmission, hashIp, ValidationError } from "@/lib/songs";

export type SubmitState = {
  status: "idle" | "success" | "error";
  message: string;
  /** Bumped on each result so the client can react to repeat submissions. */
  ts: number;
};

function clientIp(headerStore: Headers): string {
  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return headerStore.get("x-real-ip") ?? "unknown";
}

export async function submitRequest(
  _prevState: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  const fail = (message: string): SubmitState => ({
    status: "error",
    message,
    ts: Date.now(),
  });

  // Honeypot: real users never see this field, so a value means a bot.
  if (String(formData.get("company") ?? "").trim()) {
    return fail("Your submission could not be processed.");
  }

  const titles = formData.getAll("songTitle").map(String);
  const artists = formData.getAll("songArtist").map(String);
  const links = formData.getAll("songLink").map(String);
  const songs = titles.map((title, index) => ({
    title,
    artist: artists[index] ?? "",
    youtubeUrl: links[index] ?? "",
  }));

  const attendingRaw = formData.get("attending");
  const attending =
    attendingRaw === "yes" ? true : attendingRaw === "no" ? false : null;

  try {
    const headerStore = await headers();
    await createSubmission({
      name: String(formData.get("name") ?? ""),
      language: String(formData.get("language") ?? ""),
      attending,
      songs,
      ipHash: hashIp(clientIp(headerStore)),
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return fail(error.message);
    }
    console.error("Failed to save carol request", error);
    return fail("Something went wrong on our end. Please try again.");
  }

  return {
    status: "success",
    message: "Thanks! Your song request has been added. 🎄",
    ts: Date.now(),
  };
}
