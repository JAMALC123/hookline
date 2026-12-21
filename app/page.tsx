// The Check page (plan step 2.8). The page shell is static; the form is a client component.
import Link from "next/link";
import CheckForm from "./check-form";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-12">
      <header className="py-5">
        <p className="text-xl font-bold">Hookline</p>
      </header>
      <main className="flex-1">
        <CheckForm />
      </main>
      <footer className="mt-10 border-t-2 border-neutral-200 pt-6">
        <p className="text-xl font-bold">Could you spot one yourself?</p>
        <p className="mt-1">Talk to a pretend scammer on a practice phone. It takes about 3 minutes.</p>
        <Link href="/spot-the-scam" className="btn-secondary mt-4 w-full">Play Spot the Scam</Link>
      </footer>
    </div>
  );
}
