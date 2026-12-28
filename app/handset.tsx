// A phone with one message on it: while we check it (app/scanning.tsx), then with its warning signs marked (app/marked-message.tsx).
export default function Handset({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <figure className="overflow-hidden rounded-[2rem] border-[10px] border-indigo-950 bg-indigo-950 text-left shadow-xl shadow-indigo-950/20">
      <figcaption className="px-4 pb-2.5 text-center font-semibold text-indigo-100">{caption}</figcaption>
      <div className="rounded-b-[1.4rem] bg-indigo-100 px-3 py-5">{children}</div>
    </figure>
  );
}

export const BUBBLE = "rounded-3xl rounded-bl-md bg-white px-4 py-4 text-lg whitespace-pre-wrap text-indigo-950 [overflow-wrap:anywhere]";
