import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import {
  findLanding,
  landingIntro,
  landingSkills,
  landings,
} from "@/lib/landing";
import { getSkills } from "@/lib/skills";

// Prerendered with the rest of the site: the skill files are read at build
// time and are not part of the deployed server.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return landings
    .filter((landing) => landing.kind === "goal")
    .map((landing) => ({ goal: landing.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/goals/[goal]">): Promise<Metadata> {
  const { goal } = await params;
  const landing = findLanding("goal", goal);
  if (landing === undefined) {
    return {};
  }
  const count = landingSkills(landing, getSkills()).length;
  return {
    title: {
      absolute: `${landing.lead} ${landing.word} · Claude Code, Codex and Cursor`,
    },
    description: landingIntro(landing, count),
    alternates: { canonical: landing.path },
  };
}

export default async function Page({ params }: PageProps<"/goals/[goal]">) {
  const { goal } = await params;
  // Unknown names stop here, before anything reads the skill files.
  const landing = findLanding("goal", goal);
  if (landing === undefined) {
    notFound();
  }
  return <LandingPage landing={landing} />;
}
