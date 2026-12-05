"use client";

import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { useSyncExternalStore } from "react";
import { siClaude, siClaudecode, siCursor, siOpencode } from "simple-icons";
import { type ChannelId, channelIds, channels } from "@/lib/channels";

// The agent a visitor installs for, shared by every page and remembered across
// visits. The Claude app comes first: it needs no terminal.
const AGENT_STORAGE_KEY = "skills-agent";
const AGENT_CHANGE_EVENT = "skills-agent-change";
const defaultAgent: ChannelId = "claude-app";

// Keeps the choice for this page when storage is unavailable.
let pageAgent: ChannelId | null = null;

function isChannelId(value: unknown): value is ChannelId {
  return channelIds.some((id) => id === value);
}

function readAgent(): ChannelId {
  try {
    const saved = localStorage.getItem(AGENT_STORAGE_KEY);
    if (isChannelId(saved)) {
      return saved;
    }
  } catch {
    // Storage is unavailable: fall back to the choice made on this page.
  }
  return pageAgent ?? defaultAgent;
}

// "storage" carries changes from other tabs; the custom event, this one.
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(AGENT_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(AGENT_CHANGE_EVENT, onChange);
  };
}

function getServerSnapshot(): ChannelId {
  return defaultAgent;
}

export function useAgent(): [ChannelId, (agent: ChannelId) => void] {
  const agent = useSyncExternalStore(subscribe, readAgent, getServerSnapshot);

  function setAgent(next: ChannelId) {
    pageAgent = next;
    try {
      localStorage.setItem(AGENT_STORAGE_KEY, next);
    } catch {
      // Storage is unavailable: the choice lasts for this page only.
    }
    window.dispatchEvent(new Event(AGENT_CHANGE_EVENT));
  }

  return [agent, setAgent];
}

// What installing through an agent means, said plainly.
export function agentNote(agent: ChannelId): string {
  const scope =
    channels[agent].scope === "skill"
      ? "installs one skill at a time"
      : "installs a plugin at a time";
  return agent === "claude-app" ? `no terminal needed, ${scope}` : scope;
}

// Brand marks from Simple Icons, which has none for Codex or Antigravity yet
// (simple-icons#14748, simple-icons#14534); those agents and skills.sh stay
// text only.
const marks: Partial<Record<ChannelId, string>> = {
  "claude-app": siClaude.path,
  "claude-code": siClaudecode.path,
  cursor: siCursor.path,
  opencode: siOpencode.path,
};

type AgentPickerProps = {
  value: ChannelId;
  onChange: (agent: ChannelId) => void;
};

// One choice from the list: arrow keys move between agents. Below lg the
// agents don't fit on one row, so they wrap as separate chips; from lg they sit
// in one segmented bar.
export function AgentPicker({ value, onChange }: AgentPickerProps) {
  return (
    <ToggleButtonGroup
      aria-label="The app you install skills in"
      selectionMode="single"
      disallowEmptySelection
      isDetached
      selectedKeys={[value]}
      onSelectionChange={(keys) => {
        const [next] = keys;
        if (isChannelId(next)) {
          onChange(next);
        }
      }}
      className="flex-wrap justify-start gap-2 lg:gap-0 lg:rounded-full lg:bg-surface lg:p-1 lg:shadow-field"
    >
      {channelIds.map((id) => (
        <ToggleButton
          key={id}
          id={id}
          className="choice gap-2 border border-border data-[selected=true]:border-transparent lg:border-transparent"
        >
          {marks[id] === undefined ? null : (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d={marks[id]} />
            </svg>
          )}
          {channels[id].label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
