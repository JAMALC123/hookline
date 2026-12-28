export function ErrorBox({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="rounded-xl border-2 border-red-800 bg-red-50 p-4 text-red-950">{children}</p>;
}
