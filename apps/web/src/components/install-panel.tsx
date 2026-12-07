"use client";

import { Button } from "@heroui/react";
import { ArrowDown, Check, Copy } from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useState } from "react";
import { AgentPicker, useAgent } from "@/components/agent-picker";
import { StarAsk } from "@/components/repo-stats";
import {
  type ChannelId,
  channels,
  installSummary,
  installText,
} from "@/lib/channels";
import { minCopiesShown } from "@/lib/directory";
import { useMetrics } from "@/lib/use-metrics";

type InstallPanelProps = {
  collection: string;
  // Leave out skill on a plugin page: the panel then installs the whole
  // plugin, and skills.sh, which installs one skill at a time, points to the
  // plugin's skill list.
  skill?: string;
  collectionSize: number;
};

type CopyResult = { agent: ChannelId; ok: boolean };

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// The install steps for the agent picked on any page, with one button that
// copies what to paste.
export function InstallPanel({
  collection,
  skill,
  collectionSize,
}: InstallPanelProps) {
  const [agent, setAgent] = useAgent();
  const [copied, setCopied] = useState<CopyResult | null>(null);
  // Stays once a copy has worked: the confirmation is gone before a link
  // under it could be followed.
  const [starAsk, setStarAsk] = useState(false);
  const target = { collection, skill: skill ?? "" };
  const channel = channels[agent];
  const perSkill = skill === undefined && channel.scope === "skill";
  const steps = perSkill
    ? []
    : channel
        .steps(target)
        .filter((step) => skill !== undefined || !step.afterInstall);
  const text = perSkill ? "" : installText(agent, target);
  const lines = text === "" ? 0 : text.split("\n").length;
  // Copies are counted per skill, so a plugin page shows none.
  const metrics = useMetrics();
  const copies =
    skill === undefined ? 0 : (metrics?.copies[skill]?.[agent] ?? 0);
  // A result shows only for the agent it was copied for.
  const result = copied?.agent === agent ? copied : null;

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
      setCopied({ agent, ok: false });
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied({ agent, ok: true });
        setStarAsk(true);
        // A no-op when analytics is off (see instrumentation-client.ts).
        posthog.capture(
          "install_command_copied",
          skill === undefined
            ? { plugin: collection, channel: agent }
            : { skill, channel: agent },
        );
      },
      () => setCopied({ agent, ok: false }),
    );
  }

  let label = channel.copyLabel;
  if (result !== null) {
    label = result.ok ? "Copied" : "Couldn’t copy";
  }
  const copyIcon = result?.ok ? <Check /> : <Copy />;

  return (
    <section
      id="install"
      aria-labelledby="install-heading"
      className="install-panel flex flex-col gap-5 rounded-3xl p-6"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="install-heading"
          className="m-0 text-[1.75rem] font-bold tracking-[-0.04em]"
        >
          Install
        </h2>
        <span className="type-path text-muted">
          /{collection} · {pad(collectionSize)} skills
        </span>
      </div>

      <AgentPicker value={agent} onChange={setAgent} />

      {perSkill ? (
        <>
          <p className="m-0 text-[0.9375rem] leading-normal">
            {channel.label} installs one skill at a time and has no plugins.
            Each skill has its own command on its page.
          </p>
          <a
            href="#skills"
            className="link-mark type-cta self-start inline-flex items-center gap-1"
          >
            See the {collectionSize} skills <ArrowDown />
          </a>
        </>
      ) : (
        <>
          <ol className="m-0 flex list-none flex-col gap-4 p-0">
            {steps.map((step, index) => (
              <li
                key={step.text}
                className="grid grid-cols-[24px_minmax(0,1fr)] gap-x-2 gap-y-2"
              >
                <span aria-hidden="true" className="type-index text-muted">
                  {index + 1}.
                </span>
                <p className="m-0 text-[0.9375rem] leading-normal">
                  {step.text}
                </p>
                {step.code === undefined ? null : (
                  <code className="col-start-2 rounded-2xl bg-default px-4 py-3 font-mono text-[0.8125rem] leading-[1.8] wrap-anywhere whitespace-pre-wrap">
                    {step.code}
                  </code>
                )}
              </li>
            ))}
          </ol>

          <p className="m-0 text-sm leading-normal text-muted">
            {installSummary(agent, target)}.
            {channel.verified ? null : (
              <>
                {" "}
                Not yet tested in {channel.label}; these steps follow{" "}
                <a className="underline" href={channel.source}>
                  its docs
                </a>
                .
              </>
            )}
            {copies < minCopiesShown
              ? null
              : ` Copied ${copies.toLocaleString("en")} times for ${channel.label}.`}
          </p>
        </>
      )}

      {lines === 0 ? null : (
        <Button
          variant="primary"
          fullWidth
          onPress={copy}
          className="h-[52px] text-base font-semibold md:h-[52px]"
        >
          {copyIcon}
          {label}
        </Button>
      )}
      {starAsk ? <StarAsk /> : null}
      <p role="status" className="sr-only">
        {result === null
          ? ""
          : result.ok
            ? `Copied the ${channel.label} install ${lines === 1 ? "text" : "lines"}.`
            : "Couldn’t copy. Select the text above and copy it instead."}
      </p>
    </section>
  );
}
