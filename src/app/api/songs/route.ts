import { searchSongs } from "@/lib/songs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const results = await searchSongs(query);

  return Response.json({ results });
}
