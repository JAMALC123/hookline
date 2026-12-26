// The page frame for the account and sign-in pages.
import Link from "next/link";

export default function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-12">
      <header className="py-5">
        <Link href="/" className="-my-2 inline-block py-2 text-xl font-bold">Hookline</Link>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}

export function ErrorBox({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="rounded-xl border-2 border-red-800 bg-red-50 p-4 text-red-950">{children}</p>;
}
