// The private admin page (plan step 4.5): checks people marked wrong, the latest checks, and copies for the test set.
//
// Security notes (for review):
// - The lock is in the database, not here. Each query runs as the signed-in person, and row-level security gives
//   rows to the one person in `admins`. If the check below were deleted, others would see an empty page.
// - Signed out and "not the admin" look the same.
// - Messages here were written by scammers and sent by strangers. They are shown as React text only: no links,
//   no HTML. This is the page a stored script would most like to run on (npm run check:admin tests for it).
// - Its session is kept fresh by proxy.ts. Nothing on this page is cached.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { isAdmin, latestChecks, pageStart, testRows, wrongChecks } from "@/lib/admin";
import { toCsv } from "@/lib/clean-message";
import { currentUser, sessionClient } from "@/lib/session";
import CheckCard from "./check-card";
import TestSet from "./test-set";

export const metadata: Metadata = { title: "Hookline", robots: { index: false, follow: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function AdminPage({ searchParams }: { searchParams: Search }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-6">
      <Suspense fallback={<p role="status">One moment…</p>}>
        <Admin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Admin({ searchParams }: { searchParams: Search }) {
  const user = await currentUser();
  const sb = await sessionClient();
  if (!user || !sb || !(await isAdmin(sb))) {
    return (
      <>
        <h1 className="text-3xl font-bold">Page not found</h1>
        <p className="mt-3"><Link href="/account" className="text-blue-900 underline underline-offset-4">Your account</Link></p>
      </>
    );
  }

  const before = pageStart((await searchParams).before);
  const [wrong, latest, rows] = await Promise.all([before ? [] : wrongChecks(sb), latestChecks(sb, before), testRows(sb)]);

  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-3xl font-bold">Admin</h1>

      {!before && (
        <section aria-labelledby="wrong">
          <h2 id="wrong" className="text-2xl font-bold">Marked wrong ({wrong.length})</h2>
          <div className="mt-3 flex flex-col gap-4">
            {wrong.length ? wrong.map((c) => <CheckCard key={c.id} check={c} />) : <p>Nobody has marked a verdict wrong in the last 30 days.</p>}
          </div>
        </section>
      )}

      <section aria-labelledby="latest">
        <h2 id="latest" className="text-2xl font-bold">{before ? "Older checks" : "Latest checks"}</h2>
        <div className="mt-3 flex flex-col gap-4">
          {latest.checks.length ? latest.checks.map((c) => <CheckCard key={c.id} check={c} />) : <p>No checks here.</p>}
        </div>
        <p className="mt-4 flex gap-6">
          {before && <Link href="/admin" className="text-blue-900 underline underline-offset-4">Back to the newest</Link>}
          {latest.next && <Link href={`/admin?before=${encodeURIComponent(latest.next)}`} className="text-blue-900 underline underline-offset-4">Older</Link>}
        </p>
      </section>

      <TestSet rows={rows} csv={toCsv(rows)} />
    </div>
  );
}
