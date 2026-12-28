// While a check runs: the person's own message, with a line of light passing down it.
// It shows for exactly as long as the check takes, and never holds the answer back.
// The message is untrusted: text only, and hidden from screen readers so they hear "Checking your message", not the scam.
import { cleanText } from "@/lib/clean-text";
import Handset, { BUBBLE } from "./handset";

export default function Scanning({ message, picture }: { message: string; picture?: string }) {
  // The whole message is always shown. A long one gets a wider phone, and the light takes longer to pass down it.
  const text = cleanText(message).trim();
  const long = !picture && text.length > 300;
  const seconds = Math.min(5, 1.8 + (picture ? 0 : text.length / 800));
  return (
    <div className={`mx-auto flex w-full ${long ? "max-w-2xl" : "max-w-md"} flex-col gap-6 py-6`}>
      <div role="status" className="text-center">
        <p className="text-2xl font-bold">{picture ? "Reading your screenshot…" : "Checking your message…"}</p>
        <p className="mt-1">This usually takes about 5 seconds.</p>
      </div>
      <div aria-hidden="true">
        <Handset caption={picture ? "Your screenshot" : "Your message"}>
          <div className={`relative overflow-hidden rounded-3xl rounded-bl-md ${picture ? "mx-auto w-fit" : ""}`}>
            {picture ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local preview (blob: URL), not a remote image
              <img src={picture} alt="" className="max-h-[65svh] w-auto max-w-full" />
            ) : (
              <p className={`${BUBBLE} leading-relaxed`}>{text}</p>
            )}
            <div className="scan-light" style={{ animationDuration: `${seconds}s` }} />
          </div>
        </Handset>
      </div>
    </div>
  );
}
