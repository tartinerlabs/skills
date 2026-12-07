"use client";

import {
  Button,
  Kbd,
  Label,
  ListBox,
  SearchField,
  Select,
  ToggleButton,
  ToggleButtonGroup,
} from "@heroui/react";
import { audiences, type Goal, goals } from "@repo/catalog";
import { ArrowRight, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useQueryStates } from "nuqs";
import { debounce } from "nuqs/server";
import { Fragment, Suspense, useEffect, useId, useRef, useState } from "react";
import {
  type DirectoryState,
  directoryParsers,
  directoryUrlKeys,
} from "@/app/search-params";
import { AgentPicker, agentNote, useAgent } from "@/components/agent-picker";
import { SponsorRow, SponsorSlot } from "@/components/sponsor-slot";
import { channels } from "@/lib/channels";
import {
  audienceCounts,
  audienceLabels,
  audienceText,
  type DirectoryItem,
  filterItems,
  goalCounts,
  goalLabels,
  minInstallsShown,
  type Sort,
  sortItems,
  sortLabels,
  sorts,
} from "@/lib/directory";
import type { Sponsor } from "@/lib/sponsor";
import { useMetrics } from "@/lib/use-metrics";

const suggestUrl =
  "https://github.com/tartinerlabs/skills/issues/new?template=feature_request.md&title=Skill+idea%3A+";

const allGoals = "all";

// Below md the sponsor is one row in the list, after this many skills (or
// after the last one when fewer are shown).
const sponsorRowAfter = 3;

// The untouched list shows this many skills until "Show all" is pressed. A
// search or a filter shows every match.
const skillsShown = 10;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function isSort(value: unknown): value is Sort {
  return sorts.some((sort) => sort === value);
}

function isGoal(value: unknown): value is Goal {
  return goals.some((goal) => goal === value);
}

// Typing "/" anywhere but a text field jumps to search.
function useSlashToFocus(target: React.RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      const from = event.target;
      if (
        from instanceof HTMLElement &&
        (from.isContentEditable ||
          from.closest("input, textarea, select, [contenteditable]"))
      ) {
        return;
      }
      event.preventDefault();
      target.current?.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [target]);
}

type FilterOptionProps = {
  id: string;
  label: string;
  count: number;
};

function FilterOption({ id, label, count }: FilterOptionProps) {
  return (
    <ToggleButton
      id={id}
      fullWidth
      className="choice justify-between rounded-xl px-4 text-left data-[selected=true]:font-semibold"
    >
      <span>{label}</span>
      <span aria-hidden="true" className="type-nav opacity-70">
        {pad(count)}
      </span>
      <span className="sr-only">
        , {count} {count === 1 ? "skill" : "skills"}
      </span>
    </ToggleButton>
  );
}

type DirectoryProps = {
  items: DirectoryItem[];
  sponsor?: Sponsor | null;
  sponsorPageOpen?: boolean;
};

type DirectoryViewProps = Required<DirectoryProps> & {
  state: DirectoryState;
  // `typing` marks a search keystroke: the URL catches up once typing pauses.
  update: (next: Partial<DirectoryState>, typing?: boolean) => void;
};

const defaultState: DirectoryState = {
  query: "",
  goal: null,
  audience: [],
  sort: "installs",
};

// Only the browser reads the URL, so the page stays one static file. The
// prerender shows the unfiltered list, and the URL's filters apply once the
// page loads.
export function Directory({
  items,
  sponsor = null,
  sponsorPageOpen = false,
}: DirectoryProps) {
  return (
    <Suspense
      fallback={
        <DirectoryView
          items={items}
          sponsor={sponsor}
          sponsorPageOpen={sponsorPageOpen}
          state={defaultState}
          update={() => {}}
        />
      }
    >
      <DirectoryFromUrl
        items={items}
        sponsor={sponsor}
        sponsorPageOpen={sponsorPageOpen}
      />
    </Suspense>
  );
}

function DirectoryFromUrl({
  items,
  sponsor,
  sponsorPageOpen,
}: Required<DirectoryProps>) {
  const [state, setState] = useQueryStates(directoryParsers, {
    urlKeys: directoryUrlKeys,
  });

  function update(next: Partial<DirectoryState>, typing = false) {
    void setState(next, {
      limitUrlUpdates: typing && next.query !== "" ? debounce(300) : undefined,
    });
  }

  return (
    <DirectoryView
      items={items}
      sponsor={sponsor}
      sponsorPageOpen={sponsorPageOpen}
      state={state}
      update={update}
    />
  );
}

function DirectoryView({
  items: skills,
  sponsor,
  sponsorPageOpen,
  state,
  update,
}: DirectoryViewProps) {
  const metrics = useMetrics();
  // Counts arrive after the page loads; until then, or when they can't load,
  // every skill has none and "Most installed" isn't offered.
  const items = skills.map((item) => ({
    ...item,
    installs: metrics?.installs[item.name] ?? null,
  }));
  const { query, goal, audience } = state;
  const [agent, setAgent] = useAgent();
  // Below md the filters fold away so the list starts near the top.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const firstRevealedRef = useRef<HTMLAnchorElement>(null);
  const goalLabelId = useId();
  const audienceLabelId = useId();
  const filtersId = useId();

  useSlashToFocus(searchRef);

  const hasCount = (item: DirectoryItem) =>
    (item.installs ?? 0) >= minInstallsShown;
  // Until the counts load, or when they can't, every skill ties on installs,
  // so "Most installed" shows the editorial order and reorders once they come.
  const { sort } = state;
  const filters = { query, goal, audience };
  const shown = sortItems(filterItems(items, filters), sort);
  const byGoal = goalCounts(items, filters);
  const byAudience = audienceCounts(items, filters);
  const allCount = goals.reduce((sum, g) => sum + byGoal[g], 0);
  const activeFilters = (goal === null ? 0 : 1) + audience.length;
  // The column is kept while counts load, so the rows don't reflow when they
  // arrive.
  const showInstalls = metrics === undefined || shown.some(hasCount);
  const capped =
    !showAll &&
    activeFilters === 0 &&
    query === "" &&
    shown.length > skillsShown;
  const rows = capped ? shown.slice(0, skillsShown) : shown;
  const sponsorIndex = Math.min(sponsorRowAfter, rows.length) - 1;
  const columns = showInstalls
    ? "md:grid-cols-[28px_minmax(0,2.4fr)_minmax(0,1.2fr)_80px_24px]"
    : "md:grid-cols-[28px_minmax(0,2.4fr)_minmax(0,1.2fr)_24px]";

  // The button leaves the page once pressed, so focus moves to the first
  // skill it revealed. Only the button sets showAll.
  useEffect(() => {
    if (showAll) {
      firstRevealedRef.current?.focus();
    }
  }, [showAll]);

  function clearFilters() {
    update({ query: "", goal: null, audience: [] });
    searchRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <SearchField
            aria-label="Search skills"
            value={query}
            onChange={(value) => update({ query: value }, true)}
            className="flex-[1_1_380px] lg:max-w-[620px]"
          >
            <SearchField.Group className="h-[52px] rounded-full px-3">
              <SearchField.SearchIcon />
              <SearchField.Input
                ref={searchRef}
                aria-keyshortcuts="/"
                placeholder={`Search ${items.length} skills — “review my checkout”`}
                className="text-base"
              />
              {query === "" ? (
                <Kbd aria-hidden="true" className="me-1">
                  <Kbd.Content>/</Kbd.Content>
                </Kbd>
              ) : null}
              {query === "" ? null : (
                <SearchField.ClearButton className="size-6" />
              )}
            </SearchField.Group>
          </SearchField>
          <AgentPicker value={agent} onChange={setAgent} />
        </div>
        <p className="type-path m-0 text-muted">
          {items.length} skills · free and open source (MIT) · installing for{" "}
          {channels[agent].label}, {agentNote(agent)}
        </p>
      </div>

      <div className="flex flex-wrap items-start gap-x-8 gap-y-5 border-t border-foreground pt-8">
        <Button
          variant="outline"
          fullWidth
          aria-expanded={filtersOpen}
          aria-controls={filtersId}
          onPress={() => setFiltersOpen((open) => !open)}
          className="justify-between lg:hidden"
        >
          <span>Filters{activeFilters > 0 ? ` (${activeFilters})` : ""}</span>
          {filtersOpen ? <Minus /> : <Plus />}
        </Button>
        <aside
          id={filtersId}
          aria-label="Filters"
          className={`${filtersOpen ? "flex" : "hidden"} flex-[1_1_220px] flex-col gap-7 lg:flex lg:max-w-[260px]`}
        >
          <div className="flex flex-col gap-2">
            <span id={goalLabelId} className="type-path text-muted">
              Goal
            </span>
            <ToggleButtonGroup
              aria-labelledby={goalLabelId}
              selectionMode="single"
              disallowEmptySelection
              isDetached
              orientation="vertical"
              selectedKeys={[goal ?? allGoals]}
              onSelectionChange={(keys) => {
                const [next] = keys;
                update({ goal: isGoal(next) ? next : null });
              }}
              className="w-full items-stretch"
            >
              <FilterOption id={allGoals} label="All skills" count={allCount} />
              {goals.map((g) => (
                <FilterOption
                  key={g}
                  id={g}
                  label={goalLabels[g]}
                  count={byGoal[g]}
                />
              ))}
            </ToggleButtonGroup>
          </div>
          <div className="flex flex-col gap-2">
            <span id={audienceLabelId} className="type-path text-muted">
              Who it’s for
            </span>
            <ToggleButtonGroup
              aria-labelledby={audienceLabelId}
              selectionMode="multiple"
              isDetached
              orientation="vertical"
              selectedKeys={audience}
              onSelectionChange={(keys) =>
                update({ audience: audiences.filter((a) => keys.has(a)) })
              }
              className="w-full items-stretch"
            >
              {audiences.map((a) => (
                <FilterOption
                  key={a}
                  id={a}
                  label={audienceLabels[a]}
                  count={byAudience[a]}
                />
              ))}
            </ToggleButtonGroup>
          </div>
          {sponsor === null ? null : (
            <SponsorSlot sponsor={sponsor} sponsorPageOpen={sponsorPageOpen} />
          )}
        </aside>

        <section
          aria-labelledby="directory-heading"
          className="flex min-w-0 flex-[999_1_560px] flex-col gap-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2
              id="directory-heading"
              className="m-0 text-[2.25rem] leading-none font-bold tracking-[-0.045em]"
            >
              {goal === null ? "All skills" : goalLabels[goal]}{" "}
              <span className="text-muted">{pad(shown.length)}</span>
            </h2>
            <Select
              // React Aria renders once before the <Label> registers, so name it too.
              aria-label="Sort by"
              value={sort}
              onChange={(value) => {
                if (isSort(value)) {
                  update({ sort: value });
                }
              }}
              className="flex-row items-center gap-2"
            >
              <Label className="type-path text-muted">Sort by</Label>
              <Select.Trigger className="min-w-40">
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {sorts.map((s) => (
                    <ListBox.Item key={s} id={s} textValue={sortLabels[s]}>
                      {sortLabels[s]}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          </div>

          <p role="status" className="sr-only">
            {capped
              ? `${rows.length} of ${shown.length} skills`
              : shown.length === 1
                ? "1 skill"
                : `${shown.length} skills`}{" "}
            shown
          </p>

          {shown.length === 0 ? (
            <div className="flex flex-col items-start gap-4 rounded-3xl bg-surface p-8 shadow-surface">
              <p className="m-0 text-2xl font-bold tracking-[-0.03em]">
                No skills match.
              </p>
              <p className="m-0 text-muted">
                Try fewer words or clear the filters. Still nothing? Tell us
                what you need.
              </p>
              <div className="flex flex-wrap items-center gap-5">
                <Button variant="primary" onPress={clearFilters}>
                  Clear filters
                </Button>
                <a
                  className="link-mark type-cta inline-flex items-center gap-1"
                  href={suggestUrl}
                >
                  Suggest a skill <ArrowRight />
                </a>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl bg-surface shadow-surface">
              <div
                aria-hidden="true"
                className={`type-path hidden gap-4 border-b border-separator px-6 py-4 text-muted md:grid ${columns}`}
              >
                <span />
                <span>skill</span>
                <span>for</span>
                {showInstalls ? (
                  <span className="text-right">installs</span>
                ) : null}
                <span />
              </div>
              <ol aria-label="Skills" className="m-0 list-none p-0">
                {rows.map((item, index) => (
                  <Fragment key={item.name}>
                    <li
                      className={`relative grid grid-cols-[28px_minmax(0,1fr)_24px] items-center gap-4 border-b border-separator px-6 py-4 transition-colors last:border-b-0 hover:bg-surface-secondary has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-focus lg:[&:has(+[data-sponsor]:last-child)]:border-b-0 ${columns}`}
                    >
                      <span
                        aria-hidden="true"
                        className="type-index text-accent"
                      >
                        {pad(index + 1)}
                      </span>
                      <div className="flex min-w-0 flex-col gap-1">
                        <Link
                          ref={index === skillsShown ? firstRevealedRef : null}
                          href={`/skills/${item.name}`}
                          className="text-[1.0625rem] font-semibold tracking-[-0.02em] outline-none after:absolute after:inset-0 after:content-['']"
                        >
                          {item.title}
                        </Link>
                        <p className="m-0 line-clamp-2 text-[0.8125rem] text-muted">
                          {item.description}
                        </p>
                        <code className="type-nav text-muted">
                          {item.command}
                        </code>
                        <span className="text-[0.8125rem] text-muted md:hidden">
                          For {audienceText(item.audience).toLowerCase()}
                        </span>
                      </div>
                      <span className="hidden text-sm text-muted md:block">
                        {audienceText(item.audience)}
                      </span>
                      {showInstalls ? (
                        <span className="type-index hidden text-right md:block">
                          {item.installs !== null && hasCount(item) ? (
                            <>
                              {item.installs.toLocaleString("en")}
                              <span className="sr-only"> installs</span>
                            </>
                          ) : null}
                        </span>
                      ) : null}
                      <span
                        aria-hidden="true"
                        className="text-right text-muted flex justify-end"
                      >
                        <ArrowRight />
                      </span>
                    </li>
                    {sponsor !== null && index === sponsorIndex ? (
                      <SponsorRow sponsor={sponsor} />
                    ) : null}
                  </Fragment>
                ))}
              </ol>
            </div>
          )}

          {capped ? (
            <Button
              variant="outline"
              fullWidth
              onPress={() => setShowAll(true)}
            >
              Show all {shown.length} skills
            </Button>
          ) : null}

          {shown.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-dashed border-border p-6">
              <p className="m-0 text-[0.9375rem]">
                Missing a skill you need?{" "}
                <span className="text-muted">
                  Tell us, or suggest one from another author.
                </span>
              </p>
              <a
                className="link-mark type-cta inline-flex items-center gap-1"
                href={suggestUrl}
              >
                Suggest a skill <ArrowRight />
              </a>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
