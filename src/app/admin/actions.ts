"use server";

import { cookies } from "next/headers";

import { ADMIN_COOKIE } from "./cookie";

export type AuthState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function login(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return { status: "error", message: "Admin password is not configured." };
  }

  const password = String(formData.get("password") ?? "");
  if (password !== expected) {
    return { status: "error", message: "Incorrect password. Please try again." };
  }

  const store = await cookies();
  store.set(ADMIN_COOKIE, "ok", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 hours
    secure: process.env.NODE_ENV === "production",
  });

  return { status: "success", message: "" };
}

export async function logout(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}
