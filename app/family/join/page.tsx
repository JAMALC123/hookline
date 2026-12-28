// Where an invitation opens (plan step 4.7). Says who it's from and what would be shared, before anyone signs in or joins.
// The token is after the "#", so neither our server nor anyone's logs see it until the person's own browser sends it.
import type { Metadata } from "next";
import { Suspense } from "react";
import { currentUser } from "@/lib/session";
import Frame from "../../account/frame";
import { WhatTheySee } from "../shared";
import Join from "./join";

export const metadata: Metadata = { title: "Your invitation: Hookline" };

export default function JoinPage() {
  return (
    <Frame>
      <Suspense fallback={<p role="status">Opening your invitation…</p>}>
        <Content />
      </Suspense>
    </Frame>
  );
}

async function Content() {
  const user = await currentUser();
  return <Join signedInAs={user?.email ?? null}><WhatTheySee level="h2" /></Join>;
}
