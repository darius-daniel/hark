"use client";

import { useActionState } from "react";
import { KeyRound, Loader2 } from "lucide-react";

import { login, type AuthState } from "./actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthState = { status: "idle", message: "" };

export function AdminLogin() {
  const [state, action, pending] = useActionState(login, initialState);

  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <KeyRound className="size-4" />
          Admin access
        </CardTitle>
        <CardDescription>
          Enter the password to see the most requested carols.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              autoFocus
            />
          </div>

          {state.status === "error" ? (
            <p className="text-sm text-destructive">{state.message}</p>
          ) : null}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="animate-spin" />
                Checking…
              </>
            ) : (
              "Enter dashboard"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
