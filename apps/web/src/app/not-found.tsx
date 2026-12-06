import { ArrowLeft } from "lucide-react";
import Link from "next/link";

// Shown for unknown skill names and any other missing page, inside the root
// layout, so it follows the theme and gives the skip link a target.
export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col items-center justify-center gap-5 px-[clamp(20px,4vw,56px)] pt-10 pb-24 text-center"
    >
      <h1 className="type-display-sm m-0">
        There’s no page <span className="smear">here.</span>
      </h1>
      <p className="m-0 max-w-[560px] text-[1.3125rem] leading-normal text-muted">
        The link may be old, or the skill may have a new name.
      </p>
      <Link
        href="/"
        className="type-path text-muted hover:text-foreground inline-flex items-center gap-1"
      >
        <ArrowLeft /> All skills
      </Link>
    </main>
  );
}
