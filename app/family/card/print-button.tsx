"use client";
export default function PrintButton() {
  return <button type="button" className="btn-go mt-5" onClick={() => window.print()}>Print the card</button>;
}
