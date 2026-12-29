// What a scam looks or sounds like, with its three signs marked. Always our own example with invented names, never a
// copy of a real message (docs/scam-radar.md). Nothing in it is a link.
import { COLOURS } from "@/lib/highlight";
import { pieces, type Story } from "@/lib/radar/edition";
import { LOOK } from "../sign-look";

export const signLook = (n: number) => LOOK[COLOURS[n - 1]];

export function SignNumber({ n, className = "" }: { n: number; className?: string }) {
  return <span className={`inline-grid shrink-0 place-items-center rounded-full font-bold leading-none text-white ${signLook(n).tag} ${className}`}>{n}</span>;
}

function Words({ text }: { text: string }) {
  return (
    <>
      {pieces(text).map((p, i) =>
        p.sign ? (
          <span key={i}>
            <mark className={`sign-mark rounded box-decoration-clone px-1 py-0.5 text-inherit underline decoration-[3px] underline-offset-[5px] ${signLook(p.sign).mark}`}>{p.text}</mark>
            <SignNumber n={p.sign} className="mx-1 size-7 align-middle text-[0.9rem]" />
          </span>
        ) : (
          p.text
        ),
      )}
    </>
  );
}

const CAPTION = { call: "Phone call", text: "Text message", chat: "Chat message", email: "Email", web: "Website", card: "Card through the door" } as const;

export default function Exhibit({ example }: { example: Story["example"] }) {
  const { form, sender, top, text } = example;
  const body = <Words text={text} />;
  return (
    <figure className="exhibit">
      {form === "web" ? (
        <div className="exhibit-web">
          <p className="exhibit-bar"><i /><i /><i /><span>{sender}</span></p>
          {top && <p className="exhibit-shop">{top}</p>}
          <p className="exhibit-body">{body}</p>
        </div>
      ) : form === "email" || form === "card" ? (
        <div className="exhibit-paper">
          <p className="border-b-2 border-indigo-200 pb-3 font-bold">{form === "email" && <span className="font-normal">From: </span>}{sender}</p>
          {top && <p className="mt-3 text-2xl font-extrabold leading-tight">{top}</p>}
          <p className="exhibit-body">{body}</p>
        </div>
      ) : (
        <div className="handset">
          <p className="handset-bar">{CAPTION[form]}</p>
          <div className="handset-screen">
            {form === "call" ? (
              <div className="exhibit-call">
                <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3.5 21c.4-4.6 4-7 8.5-7s8.1 2.4 8.5 7Z" /></svg></span>
                <p className="text-2xl font-extrabold">{sender}</p>
                <p>On the phone now</p>
              </div>
            ) : (
              <p className="handset-from"><span aria-hidden="true">{sender[0]}</span>{sender}</p>
            )}
            <p className="handset-bubble leading-[2]">{form === "call" ? <>“{body}”</> : body}</p>
          </div>
        </div>
      )}
      <figcaption>Our own example, with made-up names. It shows how the scam works.</figcaption>
    </figure>
  );
}
