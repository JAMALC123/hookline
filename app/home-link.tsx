"use client";
// The name at the top of every page. It always leads to the main page, also from a result:
// a result has the same address as the main page, so an ordinary link would do nothing there.
import Link from "next/link";
import { BRAND } from "@/lib/brand";

export default function HomeLink() {
  return (
    <Link
      href="/"
      className="home-name"
      onClick={(e) => {
        if (window.location.pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        // A fresh load also forgets the message. Without a result on screen, keep what's been typed and go to the top.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load on purpose
        if (document.querySelector("[data-calm], [data-plans]")) window.location.assign("/");
        else window.scrollTo({ top: 0 });
      }}
    >
      {BRAND}<span className="sr-only">, main page</span>
    </Link>
  );
}
