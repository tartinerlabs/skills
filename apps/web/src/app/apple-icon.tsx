import { ImageResponse } from "next/og";

// The home-screen icon: the same mark as icon.svg on an opaque ink square.
// iOS rounds the corners itself, so the square stays full bleed.

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#18181b",
      }}
    >
      <svg
        width="128"
        height="128"
        viewBox="0 0 100 100"
        fill="#f5fbff"
        role="img"
        aria-label="Tartiner Labs"
      >
        <path d="M4.2 21.2L64.6 28.4V37L4.2 41.4ZM27.2 34.2H41.6V78.8H27.2Z" />
        <path
          fill="#669bff"
          d="M95.7 22.7L79.7 80.7A6.5 6.5 0 0 1 67.1 77.3L83.1 19.3A6.5 6.5 0 0 1 95.7 22.7Z"
        />
      </svg>
    </div>,
    size,
  );
}
