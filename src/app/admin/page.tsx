import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { LogOut, Music4, PartyPopper, Users, Vote } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAllSongs, getRecentRequests, getSummary } from "@/lib/songs";
import { logout } from "./actions";
import { ADMIN_COOKIE } from "./cookie";
import { AdminLogin } from "./login-form";

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:py-14">
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Loading dashboard…</p>
        }
      >
        <AdminContent />
      </Suspense>
    </main>
  );
}

async function AdminContent() {
  const store = await cookies();
  if (store.get(ADMIN_COOKIE)?.value !== "ok") {
    return <AdminLogin />;
  }

  const [summary, songs, requests] = await Promise.all([
    getSummary(),
    getAllSongs(),
    getRecentRequests(25),
  ]);

  const dateFormat = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Carol requests
          </h1>
          <p className="text-sm text-muted-foreground">
            The tally below updates in real time as people vote.
          </p>
        </div>
        <form action={logout}>
          <Button type="submit" variant="outline" size="sm">
            <LogOut />
            Log out
          </Button>
        </form>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Users className="size-4" />}
          label="Submissions"
          value={summary.totalSubmissions}
        />
        <StatCard
          icon={<PartyPopper className="size-4" />}
          label="Attending"
          value={summary.attending}
        />
        <StatCard
          icon={<Music4 className="size-4" />}
          label="Undecided"
          value={summary.undecided}
        />
        <StatCard
          icon={<Vote className="size-4" />}
          label="Total votes"
          value={summary.totalRequests}
        />
      </div>

      {summary.languages.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Languages:
          </span>
          {summary.languages.map((entry) => (
            <Badge key={entry.language} variant="secondary">
              {entry.language} · {entry.count}
            </Badge>
          ))}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Most requested</CardTitle>
        </CardHeader>
        <CardContent>
          {songs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No songs yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Song</TableHead>
                  <TableHead>Artist / version</TableHead>
                  <TableHead className="text-right">Votes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {songs.map((song, index) => (
                  <TableRow key={song.id}>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {index + 1}
                    </TableCell>
                    <TableCell className="font-medium">
                      {song.youtubeUrl ? (
                        <a
                          href={song.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline-offset-4 hover:underline"
                        >
                          {song.title}
                        </a>
                      ) : (
                        song.title
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {song.artist ?? "—"}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {song.count}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent submissions</CardTitle>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing yet.</p>
          ) : (
            <ul className="space-y-4">
              {requests.map((request) => (
                <li key={request.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium">
                      {request.name ?? "Anonymous"}
                    </span>
                    {request.language ? (
                      <Badge variant="outline">{request.language}</Badge>
                    ) : null}
                    <Badge
                      variant={request.attending ? "default" : "secondary"}
                    >
                      {request.attending === true
                        ? "Attending"
                        : request.attending === false
                          ? "Not attending"
                          : "Undecided"}
                    </Badge>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {dateFormat.format(request.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {request.songs
                      .map((song) =>
                        song.artist ? `${song.title} (${song.artist})` : song.title,
                      )
                      .join(", ")}
                  </p>
                  <Separator />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </span>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="font-heading text-xl font-semibold tabular-nums">
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
