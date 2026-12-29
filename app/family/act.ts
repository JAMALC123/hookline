"use client";
// Sends one change to /api/family, and keeps the button's state and the error together.
import { useState } from "react";
import type { FamilyApiResponse } from "@/lib/family-api";

type Ok = Extract<FamilyApiResponse, { ok: true }>;
const OFFLINE = "We couldn't reach Hookline. Check your internet connection and try again.";

export async function send(body: Record<string, unknown>): Promise<FamilyApiResponse> {
  try {
    const res = await fetch("/api/family", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
    return (await res.json()) as FamilyApiResponse;
  } catch {
    return { ok: false, error: "error", message: OFFLINE };
  }
}

export function useAct() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  /** Gives back the answer, or null after showing what went wrong. Stays busy after an ok if the page is about to change. */
  async function act(body: Record<string, unknown>, leaving = false): Promise<Ok | null> {
    setBusy(true);
    setError("");
    const res = await send(body);
    if (!res.ok || !leaving) setBusy(false);
    if (res.ok) return res;
    setError(res.message);
    return null;
  }
  return { act, busy, error, setError };
}
