// Where the emailed link lands (plan step 4.1). Opening this page does nothing: the button does the signing in.
// Some email apps open every link to scan it, and that must not use up a one-time link.
import type { Metadata } from "next";
import { Suspense } from "react";
import Frame from "@/app/account/frame";
import ConfirmButton from "./confirm-button";

export const metadata: Metadata = { title: "Sign in: Hookline" };

export default function ConfirmPage() {
  return (
    <Frame>
      <Suspense fallback={<p role="status">One moment…</p>}>
        <ConfirmButton />
      </Suspense>
    </Frame>
  );
}
