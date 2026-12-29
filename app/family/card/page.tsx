// A card for the fridge (plan step 4.7). The same for everyone, so it needs no account and says nothing about anyone.
import type { Metadata } from "next";
import { SiteHeader } from "../../site";
import { BackToFamily } from "../shared";
import PrintButton from "./print-button";

export const metadata: Metadata = { title: "Fridge card: Hookline" };

export default function CardPage() {
  return (
    <>
      <SiteHeader light />
      <main className="home-wrap flex-1 pb-16 pt-6">
        <div className="fridge-tools">
          <BackToFamily />
          <p className="mt-5 text-lg">Print it, or copy it onto paper. Don&apos;t write your safe word on it.</p>
          <PrintButton />
        </div>
        <article className="fridge-card">
          <h1>Does this call feel wrong?</h1>
          <ol>
            <li><strong>Says they&apos;re family?</strong> Ask, “What&apos;s our word?”</li>
            <li><strong>Hang up.</strong> You don&apos;t have to be polite.</li>
            <li><strong>Ring back yourself</strong>, on a number you already have.</li>
          </ol>
          <p className="fridge-bank"><strong>Your bank: 159</strong> or the number on the back of your card</p>
          <h2>Family I can ring</h2>
          <div className="fridge-lines" aria-hidden="true"><i /><i /><i /></div>
          <p className="fridge-small">Never move money, share a code or keep a secret because a caller tells you to.</p>
        </article>
      </main>
    </>
  );
}
