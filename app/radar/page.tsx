// The Scam Radar (plan step 4.4): this week's edition.
import type { Metadata } from "next";
import { latest } from "@/lib/radar/editions";
import RadarView from "./view";

export const metadata: Metadata = {
  title: "Scam Radar: what's going round this week",
  description: "Three scams going round in the UK this week, how to spot each one and what to do. Every fact has its source.",
};

export default function RadarPage({ searchParams }: PageProps<"/radar">) {
  return <RadarView edition={latest()} search={searchParams} />;
}
