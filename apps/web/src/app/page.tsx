import type { Metadata } from "next";
import { Directory } from "@/components/directory";
import { toDirectoryItem } from "@/lib/directory";
import { getSkills } from "@/lib/skills";

// The skills are read from the repository at build time, so the whole page
// has to come from the prerender.
export const ensureStatic = "navigation";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const items = getSkills().map(toDirectoryItem);

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-5 px-[clamp(20px,4vw,56px)] pt-10 pb-18"
    >
      <h1 className="type-display-sm m-0">
        Skills that teach Claude how you <span className="smear">work.</span>
      </h1>
      <Directory items={items} />
    </main>
  );
}
