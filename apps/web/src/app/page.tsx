import type { Metadata } from "next";
import { Directory } from "@/components/directory";
import { JsonLd } from "@/components/json-ld";
import { LandingLinks } from "@/components/landing-page";
import { toDirectoryItem } from "@/lib/directory";
import { landingSkills, landings } from "@/lib/landing";
import { siteName, siteUrl } from "@/lib/site";
import { getSkills } from "@/lib/skills";

// The skills are read from the repository at build time, so the whole page
// has to come from the prerender.
export const ensureStatic = "navigation";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const skills = getSkills();
  const items = skills.map(toDirectoryItem);

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-5 px-[clamp(20px,4vw,56px)] pt-10 pb-18"
    >
      <h1 className="type-display-sm m-0">
        Skills that teach Claude how you <span className="smear">work.</span>
      </h1>
      <Directory items={items} />
      <div className="pt-11">
        <LandingLinks
          heading="Guides."
          aside="The skills for your role or goal."
          items={landings.map((landing) => ({
            ...landing,
            count: landingSkills(landing, skills).length,
          }))}
        />
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              name: siteName,
              url: siteUrl.href,
              publisher: {
                "@type": "Organization",
                name: "Tartiner Labs",
                url: "https://tartinerlabs.com",
                sameAs: ["https://github.com/tartinerlabs"],
              },
            },
            {
              "@type": "ItemList",
              name: "Agent skills",
              numberOfItems: skills.length,
              itemListElement: skills.map((skill, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: skill.title,
                url: new URL(`/skills/${skill.name}`, siteUrl).href,
              })),
            },
          ],
        }}
      />
    </main>
  );
}
