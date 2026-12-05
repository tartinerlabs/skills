"use client";

import { Button } from "@heroui/react";
import { Check, Copy } from "lucide-react";
import Link from "next/link";
import posthog from "posthog-js";
import { useEffect, useState } from "react";

type ModInstallProps = {
  mod: string;
  commands: string[];
};

// A mod installs in Claude Code alone, so its panel has no agent picker: the
// two commands and a button that copies them.
export function ModInstall({ mod, commands }: ModInstallProps) {
  const [copied, setCopied] = useState<boolean | null>(null);

  useEffect(() => {
    if (copied === null) {
      return;
    }
    const timer = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  function copy() {
    // Insecure origins and some webviews have no clipboard API at all.
    if (navigator.clipboard === undefined) {
      setCopied(false);
      return;
    }
    navigator.clipboard.writeText(commands.join("\n")).then(
      () => {
        setCopied(true);
        // A no-op when analytics is off (see instrumentation-client.ts).
        posthog.capture("install_command_copied", {
          mod,
          channel: "claude-code",
        });
      },
      () => setCopied(false),
    );
  }

  let label = "Copy both commands";
  if (copied !== null) {
    label = copied ? "Copied" : "Couldn’t copy";
  }
  const copyIcon = copied ? (
    <Check aria-hidden="true" className="icon" />
  ) : (
    <Copy aria-hidden="true" className="icon" />
  );

  return (
    <section
      id="install"
      aria-labelledby="install-heading"
      className="install-panel flex flex-col gap-[18px] rounded-[28px] p-7"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="install-heading"
          className="m-0 text-[1.75rem] font-bold tracking-[-0.04em]"
        >
          Install
        </h2>
        <span className="type-path text-muted">/mods · {mod}</span>
      </div>

      <ol className="m-0 flex list-none flex-col gap-3.5 p-0">
        {[
          "In Claude Code, add the Tartiner Labs marketplace:",
          "Install the mod:",
        ].map((text, index) => (
          <li
            key={text}
            className="grid grid-cols-[24px_minmax(0,1fr)] gap-x-2 gap-y-2"
          >
            <span aria-hidden="true" className="type-index text-muted">
              {index + 1}.
            </span>
            <p className="m-0 text-[0.9375rem] leading-normal">{text}</p>
            <code className="col-start-2 rounded-2xl bg-default px-4 py-3 font-mono text-[0.8125rem] leading-[1.8] break-all whitespace-pre-wrap">
              {commands[index]}
            </code>
          </li>
        ))}
      </ol>

      <p className="m-0 text-sm leading-normal text-muted">
        Installs this mod alone. Added the marketplace before, for skills or
        another mod? The second command is enough.
      </p>

      <Button
        variant="primary"
        fullWidth
        onPress={copy}
        className="h-[52px] text-base font-semibold md:h-[52px]"
      >
        {copyIcon}
        {label}
      </Button>
      <p role="status" className="sr-only">
        {copied === null
          ? ""
          : copied
            ? "Copied the install commands."
            : "Couldn’t copy. Select the text above and copy it instead."}
      </p>
      <p className="m-0 text-sm leading-normal text-muted">
        Using the Claude app, Codex or Cursor? Mods don’t run there.{" "}
        <Link href="/plugins" className="underline">
          Try the plugins
        </Link>
        .
      </p>
    </section>
  );
}
