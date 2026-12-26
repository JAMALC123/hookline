// The Check page (plan step 2.8). The page shell is static; the form is a client component.
import Link from "next/link";
import { freeLimits } from "@/lib/free-limit";
import { allowanceText } from "@/lib/check-ui";
import CheckForm from "./check-form";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-12">
      <Link href="/scammed" className="-mx-5 flex min-h-14 items-center justify-center bg-red-50 px-5 py-3 text-center font-bold text-red-900 underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-inset sm:mx-0 sm:rounded-b-xl">Been scammed? Get help now</Link>
      <header className="flex items-center justify-between py-5">
        <p className="text-xl font-bold">Hookline</p>
        <Link href="/account" className="-my-2 py-2 font-semibold text-blue-900 underline underline-offset-4">Your account</Link>
      </header>
      <main className="flex-1">
        <CheckForm allowance={allowanceText(freeLimits())} />
      </main>
      <footer className="mt-10 border-t-2 border-neutral-200 pt-6">
        <p className="text-xl font-bold">Could you spot one yourself?</p>
        <p className="mt-1">Talk to a pretend scammer on a practice phone. It takes about 3 minutes.</p>
        <Link href="/spot-the-scam" className="btn-secondary mt-4 w-full">Play Spot the Scam</Link>
      </footer>
    </div>
  );
}
