// The About, Contact and Privacy pages: what people and AI assistants read to
// check who runs the site. The privacy text describes what the code does
// (instrumentation-client.ts, api/metrics, the theme toggle); change them
// together.

export type InfoLink = { label: string; href: string };

export type InfoSection = {
  heading: string;
  paragraphs: string[];
  links?: InfoLink[];
};

export type InfoPage = {
  path: "/about" | "/contact" | "/privacy";
  // The heading, with its last word marked like the other pages' headings.
  title: string;
  description: string;
  sections: InfoSection[];
};

const repo = "https://github.com/tartinerlabs/skills";

export const infoPages = {
  about: {
    path: "/about",
    title: "About Tartiner Labs skills",
    description:
      "Who makes the Tartiner Labs skills, what an agent skill is, and where the source lives.",
    sections: [
      {
        heading: "What this site is",
        paragraphs: [
          "This site is the directory of the agent skills published by Tartiner Labs. A skill is a short Markdown file that teaches an AI coding agent how to do one job well: make a clean commit, open a pull request, audit a screen for accessibility, check dependencies before installing them. The agent reads the file when the job comes up, so you get the same careful result each time without explaining it again.",
          "Every skill is free and open source under the MIT licence. There are no accounts, no paid plans and nothing to sign up for. Each skill has a page here with what it covers and how to install it.",
        ],
      },
      {
        heading: "Where the skills work",
        paragraphs: [
          "The skills follow the open Agent Skills format, so one file works in many agents. They install in Claude Code and the Claude app, Codex, Cursor, OpenCode and Antigravity, and one at a time through skills.sh. They ship in themed plugins (workflow, quality, security, tooling, design and business), each installing its set of skills in one go, and every release is validated before it goes out. Alongside them are mods for Claude Code: small add-ons that change Claude Code itself, such as a line above the prompt showing usage limits or git status.",
        ],
        links: [
          { label: "Agent Skills format", href: "https://agentskills.io" },
          { label: "skills.sh", href: "https://skills.sh" },
        ],
      },
      {
        heading: "Who makes them",
        paragraphs: [
          "Tartiner Labs is a small software studio that builds apps and the tools around them. The skills are the working habits from that work, written down so an agent can follow them. The source, the release notes and the issue tracker are all public on GitHub.",
        ],
        links: [
          { label: "Tartiner Labs", href: "https://tartinerlabs.com" },
          {
            label: "Tartiner Labs on GitHub",
            href: "https://github.com/tartinerlabs",
          },
          { label: "Skills source code", href: repo },
          { label: "Release notes", href: `${repo}/releases` },
        ],
      },
      {
        heading: "For AI assistants",
        paragraphs: [
          "The site is built to be read by programs as well as people. /llms.txt lists every skill, plugin and mod with guidance on when to use them, each skill, plugin and mod page has a Markdown version at its address plus .md, /plugins and /mods answer as /plugins.md and /mods.md, and any page requested with the header Accept: text/markdown answers in Markdown.",
        ],
        links: [{ label: "llms.txt", href: "/llms.txt" }],
      },
    ],
  },
  contact: {
    path: "/contact",
    title: "Contact Tartiner Labs",
    description:
      "How to report a problem with a skill, ask for a new one, or reach Tartiner Labs.",
    sections: [
      {
        heading: "Report a problem or ask for a skill",
        paragraphs: [
          "The fastest way to reach us is a GitHub issue. Open one when a skill gives a wrong result, when install steps fail in your agent, when something on this site is broken or out of date, or when you want a skill that does not exist yet. Say which skill and which agent you use, and paste what you ran and what came back. Issues are public, so others with the same problem can find the answer.",
        ],
        links: [
          { label: "Open an issue", href: `${repo}/issues/new/choose` },
          { label: "Browse existing issues", href: `${repo}/issues` },
        ],
      },
      {
        heading: "Contribute",
        paragraphs: [
          "The skills are open source and pull requests are welcome. The contributing guide explains how a skill is laid out, how to run the validator, and what a good change looks like. Small fixes to wording or commands are as welcome as new skills.",
        ],
        links: [
          {
            label: "Contributing guide",
            href: `${repo}/blob/main/CONTRIBUTING.md`,
          },
        ],
      },
      {
        heading: "Security reports",
        paragraphs: [
          "If you find a security problem in a skill, a plugin manifest or this site, please do not post the details in a public issue. Report it privately through GitHub's security advisories for the repository, and we will reply there.",
        ],
        links: [
          {
            label: "Report a vulnerability",
            href: `${repo}/security/advisories/new`,
          },
        ],
      },
      {
        heading: "Everything else",
        paragraphs: [
          "For anything that is not about the skills, the Tartiner Labs website and GitHub organisation are the places to start.",
        ],
        links: [
          { label: "Tartiner Labs", href: "https://tartinerlabs.com" },
          {
            label: "Tartiner Labs on GitHub",
            href: "https://github.com/tartinerlabs",
          },
        ],
      },
    ],
  },
  privacy: {
    path: "/privacy",
    title: "Privacy on this site",
    description:
      "What this site collects when you visit: no accounts, no cookies, and cookieless page analytics.",
    sections: [
      {
        heading: "The short version",
        paragraphs: [
          "This site has no accounts and no ad networks, and it sets no cookies. Its one form, the sponsor bid form on /sponsor, only fills in a public GitHub issue in a new tab and sends nothing to us. The directory may show one sponsor: a plain link with a short line, and sometimes a logo image. We choose it ourselves; no ad network is involved. A sponsor's logo loads from the sponsor's own server, which sees your IP address and browser details like any image request, but not which page you are on. You can read every page and copy every install command without telling us who you are. We do not sell or share data about visitors.",
        ],
      },
      {
        heading: "Analytics",
        paragraphs: [
          "We use PostHog in cookieless mode to count page views, and to count when someone copies an install command (which skill, and which agent's steps). It also records how fast each page loads and responds (its web vitals), and any error the site's code hits in your browser, with the error message, the page and your browser type, so we can fix it. When there is a sponsor, a click on its link is counted as a sponsor_clicked event with the sponsor's name; the link opens without telling the sponsor which page you came from. Nothing is stored in your browser for this and no profile of you is kept. PostHog tells visitors apart with a hash made on its servers that changes every day, instead of an identifier kept on your device.",
        ],
        links: [
          {
            label: "PostHog privacy policy",
            href: "https://posthog.com/privacy",
          },
        ],
      },
      {
        heading: "What your browser stores",
        paragraphs: [
          "If you switch between the light and dark theme, your choice is saved in your browser's local storage under the name skills-theme, so the site looks the same on your next visit. If you pick the agent you install skills for, that choice is saved there too, under the name skills-agent, so every page shows that agent's install steps. Neither leaves your browser, and clearing site data removes them.",
        ],
      },
      {
        heading: "Hosting and other services",
        paragraphs: [
          "The site is hosted on Vercel, which, like any web host, processes your IP address and browser details to deliver pages and keeps short-lived request logs. The install counts, GitHub stars and latest release shown on the pages are fetched by our server from skills.sh and GitHub, so your browser does not contact those services until you follow a link to them. The one exception is a sponsor's logo, when there is one, which your browser loads from the sponsor's own server without a referrer. The copy counts on skill pages and the stats page (per skill, per agent and per week) are totals our server reads from PostHog, with nothing about any one visitor.",
        ],
        links: [
          {
            label: "Vercel privacy policy",
            href: "https://vercel.com/legal/privacy-policy",
          },
        ],
      },
      {
        heading: "The skills themselves",
        paragraphs: [
          "A skill is a text file that runs inside your own AI agent. Installing or using one sends nothing to Tartiner Labs. What your agent does with your code and prompts is covered by that agent's own privacy terms.",
        ],
      },
      {
        heading: "Questions",
        paragraphs: [
          "If you have a question about privacy on this site, open an issue on GitHub or see the contact page.",
        ],
        links: [{ label: "Contact", href: "/contact" }],
      },
    ],
  },
} as const satisfies Record<string, InfoPage>;
