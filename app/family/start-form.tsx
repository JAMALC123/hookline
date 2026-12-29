"use client";
// The payer's first step: their own first name. Nothing else is needed to open the house.
import { useState } from "react";
import { ErrorBox } from "../account/error-box";
import { useAct } from "./act";
import NameField from "./name-field";

export default function StartForm() {
  const [name, setName] = useState("");
  const { act, busy, error } = useAct();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (await act({ op: "start", name }, true)) window.location.replace("/family");
  }
  return (
    <form method="dialog" onSubmit={submit} noValidate className="check-card flex flex-col gap-5">
      {error && <ErrorBox>{error}</ErrorBox>}
      <NameField id="my-name" label="What does your family call you?" hint="Your first name, or Mum, Dad or Nan." value={name} onChange={setName} />
      <button type="submit" className="btn-go w-full" disabled={busy}>{busy ? "Opening the door…" : "Open our house"}</button>
    </form>
  );
}
