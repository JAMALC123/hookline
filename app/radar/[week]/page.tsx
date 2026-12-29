// One week's Scam Radar, at an address that never changes: /radar/2026-12-28
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dayText } from "@/lib/radar/edition";
import { EDITIONS, getEdition } from "@/lib/radar/editions";
import RadarView from "../view";

export function generateStaticParams() {
  return EDITIONS.map((e) => ({ week: e.week }));
}

export async function generateMetadata({ params }: PageProps<"/radar/[week]">): Promise<Metadata> {
  const edition = getEdition((await params).week);
  return { title: edition ? `Scam Radar: week of ${dayText(edition.week, true)}` : "Scam Radar" };
}

export default async function RadarWeekPage({ params, searchParams }: PageProps<"/radar/[week]">) {
  const edition = getEdition((await params).week);
  if (!edition) notFound();
  return <RadarView edition={edition} search={searchParams} />;
}
