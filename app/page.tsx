// The Check page (plan step 2.8). The page shell is static; the form is a client component.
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
    </div>
  );
}
