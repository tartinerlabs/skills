import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The social card both opengraph-image routes draw, in the light theme: the
// T logo with its cobalt slash, a big title with its last word smeared in cobalt, and a line under
// it. Colours are the oklch tokens from globals.css, in hex for the renderer.

export const ogSize = { width: 1200, height: 630 };

const canvas = "#e6f2fb"; // --background
const ink = "#18181b"; // --foreground
const muted = "#4c5760"; // --muted
const accent = "#2867e4"; // --accent
const accentInk = "#f9fcff"; // --accent-foreground

// The card's fonts are files in assets/, read once at module scope as the
// Next.js ImageResponse docs show. Three files keep the fonts under the
// documented 500KB limit, so the brand line uses Bold rather than SemiBold.
const fontDir = join(process.cwd(), "assets");

const fonts = await Promise.all(
  (
    [
      ["Geist-Regular.ttf", "Geist", 400],
      ["Geist-Bold.ttf", "Geist", 700],
      ["GeistMono-Regular.ttf", "Geist Mono", 400],
    ] as const
  ).map(async ([file, name, weight]) => ({
    name,
    data: await readFile(join(fontDir, file)),
    weight,
    style: "normal" as const,
  })),
);

type OgImageProps = {
  // Mono label at the top right, e.g. the skill's command.
  path: string;
  title: string;
  // The line under the title; cut to two lines' worth.
  line: string;
};

function clip(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export async function ogImage({ path, title, line }: OgImageProps) {
  const words = title.split(" ");
  const last = words.pop() ?? "";
  const titleSize = title.length > 28 ? 88 : 112;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: canvas,
        color: ink,
        fontFamily: "Geist",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 30,
            fontWeight: 700,
          }}
        >
          <svg
            width="38"
            height="38"
            viewBox="0 0 100 100"
            fill={ink}
            role="img"
            aria-label="Tartiner Labs"
          >
            <path d="M4.2 21.2L64.6 28.4V37L4.2 41.4ZM27.2 34.2H41.6V78.8H27.2Z" />
            <path
              fill={accent}
              d="M95.7 22.7L79.7 80.7A6.5 6.5 0 0 1 67.1 77.3L83.1 19.3A6.5 6.5 0 0 1 95.7 22.7Z"
            />
          </svg>
          Tartiner Labs
          <span
            style={{ fontFamily: "Geist Mono", fontSize: 22, color: muted }}
          >
            /skills
          </span>
        </div>
        <span style={{ fontFamily: "Geist Mono", fontSize: 24, color: muted }}>
          {path}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          fontSize: titleSize,
          fontWeight: 700,
          lineHeight: 1,
          rowGap: 0.08 * titleSize,
          letterSpacing: -0.05 * titleSize,
        }}
      >
        {words.map((word, index) => (
          // Words repeat ("how you work"), so the index keeps keys unique.
          // biome-ignore lint/suspicious/noArrayIndexKey: static image, never re-rendered
          <span key={index} style={{ marginRight: 0.25 * titleSize }}>
            {word}
          </span>
        ))}
        <span
          style={{
            position: "relative",
            display: "flex",
            color: accentInk,
            padding: `0 ${0.14 * titleSize}px`,
          }}
        >
          <span
            style={{
              position: "absolute",
              top: 0.1 * titleSize,
              left: -0.04 * titleSize,
              right: -0.06 * titleSize,
              bottom: -0.06 * titleSize,
              background: accent,
              borderRadius: `${0.16 * titleSize}px ${0.4 * titleSize}px ${0.22 * titleSize}px ${0.5 * titleSize}px`,
              transform: "rotate(-2.5deg)",
            }}
          />
          {`${last}.`}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          fontSize: 32,
          lineHeight: 1.35,
          color: muted,
          maxWidth: 980,
        }}
      >
        {clip(line, 120)}
      </div>
    </div>,
    { ...ogSize, fonts },
  );
}
