"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { submitRequest, type SubmitState } from "@/app/actions";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SongField } from "@/components/song-field";

const initialState: SubmitState = { status: "idle", message: "", ts: 0 };

const LANGUAGES = [
  "English",
  "Hausa",
  "Igbo",
  "Yoruba",
  "Nigerian Pidgin",
  "French",
  "Other",
];

const ATTENDING = [
  { value: "yes", label: "Yes, I'll be there" },
  { value: "no", label: "Sorry, can't make it" },
];

export function RequestForm() {
  const [state, formAction, pending] = useActionState(
    submitRequest,
    initialState,
  );

  useEffect(() => {
    if (state.status === "success") {
      toast.success(state.message);
    } else if (state.status === "error") {
      toast.error(state.message);
    }
  }, [state]);

  // Remount the fields (and clear their state) after each success.
  const formKey = state.status === "success" ? state.ts : "form";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Request a song</CardTitle>
        <CardDescription>
          Suggest up to three carols for the Christmas service. Your name is
          optional, so anonymous requests are welcome.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RequestFields key={formKey} action={formAction} pending={pending} />
      </CardContent>
    </Card>
  );
}

function RequestFields({
  action,
  pending,
}: {
  action: (formData: FormData) => void;
  pending: boolean;
}) {
  const [language, setLanguage] = useState<string | null>(null);
  const [attending, setAttending] = useState<string | null>(null);

  return (
    <form action={action} className="space-y-5">
      {/* Honeypot: hidden from people, tempting to bots. */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input
          id="company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="name">Your name</Label>
        <Input
          id="name"
          name="name"
          placeholder="Anonymous friend"
          autoComplete="name"
        />
      </div>

      <div className="space-y-3">
        <SongField index={0} required />
        <SongField index={1} />
        <SongField index={2} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="language">Preferred language</Label>
          <Select
            name="language"
            value={language}
            onValueChange={(value) => setLanguage(value as string | null)}
          >
            <SelectTrigger id="language" className="w-full">
              <SelectValue placeholder="Any / no preference" />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="attending">Will you be attending?</Label>
          <Select
            name="attending"
            value={attending}
            onValueChange={(value) => setAttending(value as string | null)}
          >
            <SelectTrigger id="attending" className="w-full">
              <SelectValue placeholder="Help us plan turnout" />
            </SelectTrigger>
            <SelectContent>
              {ATTENDING.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? (
          <>
            <Loader2 className="animate-spin" />
            Sending…
          </>
        ) : (
          <>
            <Send />
            Submit request
          </>
        )}
      </Button>
    </form>
  );
}
