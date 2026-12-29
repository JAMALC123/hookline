"use client";
// "Send this to your family": opens the phone's share menu, or copies the words where there isn't one.
import { useState } from "react";

export default function Share({ text }: { text: string }) {
  const [note, setNote] = useState("");
  async function send() {
    try {
      if (navigator.share) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      setNote("Copied. Paste it into a message to your family.");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // they closed the share menu
      setNote("That didn't work on this device. You can read it out to them instead.");
    }
  }
  return (
    <div>
      <button type="button" onClick={send} className="btn-go w-full sm:w-auto">Send it to my family</button>
      <p role="status" className="mt-3 font-semibold">{note}</p>
    </div>
  );
}
