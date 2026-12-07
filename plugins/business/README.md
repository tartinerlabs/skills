# business

Business skills — monetisation, pricing, idea validation, reporting, fact-checking, and proposals.

<!-- illustration: a small shop counter with a ledger book lying open, a cash tin and a hand bell, a blank price board hanging above — the business side of a product. No currency symbols. The cash tin is the single cobalt accent. -->

One of the six [Tartiner Labs skill collections](../../README.md). Once the plugin is installed, invoke a skill through your agent's skill or command interface, for example `/business:monetisation` in Claude Code.

## Skills

| Skill | Description |
|-------|-------------|
| [monetisation](skills/monetisation) | Choose how a product earns, with the arithmetic and the tests that confirm or stop it |
| [pricing](skills/pricing) | Set a price, package the plans, and change a price safely |
| [idea-validation](skills/idea-validation) | Check an idea is worth building, with kill criteria set in advance |
| [business-report](skills/business-report) | Turn exports from several systems into one sourced, reconciled report |
| [fact-check](skills/fact-check) | Check a draft's numbers and sources before it goes out |
| [proposal](skills/proposal) | Write or review a client proposal, statement of work, or sponsorship offer |

## Installation

**Claude Code**

```bash
claude plugin marketplace add tartinerlabs/skills
claude plugin install business@tartinerlabs
```

**Codex and Cursor:** open this repository in the app and install `business` from the repo marketplace.

**OpenCode** (v2):

```bash
opencode plugin add 'github:tartinerlabs/skills#main::path:plugins/business'
```

**skills.sh**, one skill at a time:

```bash
pnpm dlx skills add tartinerlabs/skills/monetisation
```

The [root README](../../README.md#installation) has the details for every channel.

## License

MIT
