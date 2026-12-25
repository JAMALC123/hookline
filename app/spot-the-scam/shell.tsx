// The page frame shared by the drill menu, the "before you start" page and the ending.
import Link from "next/link";

export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-linear-to-b from-indigo-100 via-violet-50 to-white">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-12">
        <header className="py-5">
          <Link href="/" className="-my-2 inline-block py-2 text-xl font-bold">Hookline</Link>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
