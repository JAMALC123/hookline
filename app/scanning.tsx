// While a check runs: the person's own message, with a line of light passing down it.
// It shows for exactly as long as the check takes, and never holds the answer back.
// The message is untrusted: text only, and hidden from screen readers so they hear "Checking your message", not the scam.
import { cleanText } from "@/lib/clean-text";
import Handset, { BUBBLE } from "./handset";

export default function Scanning({ message, picture }: { message: string; picture?: string }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6">
      <div role="status" className="text-center">
        <p className="text-2xl font-bold">{picture ? "Reading your screenshot…" : "Checking your message…"}</p>
        <p className="mt-1">This usually takes about 5 seconds.</p>
      </div>
      <div aria-hidden="true">
        <Handset caption={picture ? "Your screenshot" : "Your message"}>
          <div className="relative max-h-96 overflow-hidden rounded-3xl rounded-bl-md">
            {picture ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local preview (blob: URL), not a remote image
              <img src={picture} alt="" className="w-full" />
            ) : (
              <p className={`${BUBBLE} leading-relaxed`}>{cleanText(message).trim()}</p>
            )}
            <div className="scan-light" />
          </div>
        </Handset>
      </div>
    </div>
  );
}
