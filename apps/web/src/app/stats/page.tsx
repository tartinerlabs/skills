import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Stats } from "@/components/stats";
import { getMods } from "@/lib/mods";
import { getPlugins } from "@/lib/plugins";
import { getSkills } from "@/lib/skills";

// The skills are read from the repository at build time, so the whole page
// has to come from the prerender. The counts load in the browser.
export const ensureStatic = "navigation";

const description =
  "How many times the Tartiner Labs skills have been installed, which skills and plugins lead, and which agents people install them for.";

export const metadata: Metadata = {
  title: "Stats",
  description,
  alternates: { canonical: "/stats" },
};

export default function StatsPage() {
  const skills = getSkills();
  const plugins = getPlugins(skills);

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-12 px-[clamp(20px,4vw,56px)] pt-10 pb-24"
    >
      <div className="flex flex-col gap-6">
        <Link
          href="/"
          className="type-path self-start text-muted hover:text-foreground inline-flex items-center gap-1"
        >
          <ArrowLeft size={16} aria-hidden="true" /> All skills
        </Link>
        <h1 className="type-display-sm m-0">
          The skills, in <span className="smear">numbers.</span>
        </h1>
      </div>
      <Stats
        skills={skills.map(({ name, title, collection }) => ({
          name,
          title,
          collection,
        }))}
        plugins={plugins.map(({ name, title }) => ({ name, title }))}
        mods={getMods().length}
      />
    </main>
  );
}
