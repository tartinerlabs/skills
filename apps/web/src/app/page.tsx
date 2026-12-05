import { Button, Label, ListBox, Select, Tabs } from "@heroui/react";

// Temporary theme test page: replaced by the directory in a later layer.
const sorts = ["Featured", "Most installed", "Newest", "A–Z"];

const agents = [
  { id: "claude-app", label: "Claude app", note: "No terminal needed." },
  {
    id: "claude-code",
    label: "Claude Code",
    note: "Installs the Workflow collection — all six skills.",
  },
  {
    id: "codex",
    label: "Codex",
    note: "Installs the Workflow collection — all six skills.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-12 px-[clamp(20px,4vw,56px)] pt-12 pb-18">
      <section className="flex flex-col gap-5">
        <span className="type-path text-muted">/theme-test · 01</span>
        <h1 className="type-display m-0">
          Skills that teach Claude how you <span className="smear">work.</span>
        </h1>
        <p className="m-0 max-w-[560px] text-[21px] leading-normal text-muted">
          A temporary page to check the theme: real HeroUI components on the
          tinted canvas, in light and dark.
        </p>
        <p className="m-0 max-w-[560px] text-base leading-normal">
          Body text sits on the canvas at more than 4.5:1 in both themes. Read
          the{" "}
          <a className="link-mark" href="#components">
            component checks
          </a>{" "}
          below.
        </p>
      </section>

      <section id="components" className="flex flex-col gap-6">
        <h2 className="type-heading m-0">
          Components <span className="text-muted">03</span>
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" size="lg">
            Copy commands
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
        </div>

        <Select className="w-64" defaultValue="Featured">
          <Label className="type-path text-muted">Sort by</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {sorts.map((sort) => (
                <ListBox.Item key={sort} id={sort} textValue={sort}>
                  {sort}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>

        <Tabs className="max-w-xl">
          <Tabs.ListContainer>
            <Tabs.List aria-label="Where you use Claude">
              {agents.map((agent) => (
                <Tabs.Tab key={agent.id} id={agent.id}>
                  {agent.label}
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.ListContainer>
          {agents.map((agent) => (
            <Tabs.Panel
              key={agent.id}
              id={agent.id}
              className="rounded-3xl bg-surface p-6"
            >
              <p className="m-0">{agent.note}</p>
            </Tabs.Panel>
          ))}
        </Tabs>
      </section>
    </main>
  );
}
