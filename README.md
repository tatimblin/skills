# skills

[![skills.sh](https://skills.sh/b/tatimblin/skills)](https://skills.sh/tatimblin/skills)

Agent skills by [Tristan Timblin](https://github.com/tatimblin). Each one is a self-contained
directory under [`skills/`](skills/) — a `SKILL.md`, plus whatever reference docs and scripts
it needs. They work in Claude Code, Cursor, Codex, and ~20 other agents.

## Install

Via the [`skills`](https://skills.sh) CLI, into whichever agents you pick:

```bash
npx skills add tatimblin/skills                       # all of them
npx skills add tatimblin/skills --skill volo-sports   # just one
npx skills add tatimblin/skills --list                # see what's here first
```

Or as a Claude Code plugin, which adds version tracking and automatic updates:

```
/plugin marketplace add tatimblin/skills
/plugin install eero-sonos@tatimblin-skills
/plugin install volo-sports@tatimblin-skills
/plugin install local-routine@tatimblin-skills
/plugin install refresh-calendar@tatimblin-skills
/plugin install executive-assistant@tatimblin-skills
/plugin install ea-email@tatimblin-skills
/plugin install ea-calendar@tatimblin-skills
/plugin install ea-chef@tatimblin-skills
/plugin install remotion-scene-primitives@tatimblin-skills
/plugin install keyboard-sounds@tatimblin-skills
/plugin install remotion-terminal-replay@tatimblin-skills
/plugin install aptitude-contribution@tatimblin-skills
/plugin install subagent-graph@tatimblin-skills
```

**`local-routine` needs the plugin install to actually fire.** It ships a
`SessionStart` hook that surfaces due routines, and only the plugin rail
registers hooks automatically. The `npx skills add` rail copies its files —
the skill loads and is usable, but nothing it schedules will ever surface
until a hook is wired up by hand; see
[`skills/local-routine/references/hooks.md`](skills/local-routine/references/hooks.md)
for the manual `settings.json` entry if you install this way. This applies
only to `local-routine`; `refresh-calendar` depends on it for scheduling but
has no hook of its own, and the other skills here need no hook at all.

## Skills

| Skill | What it does |
|---|---|
| [`eero-sonos`](skills/eero-sonos/) | Diagnoses and fixes Sonos speakers misbehaving on an eero mesh network |
| [`volo-sports`](skills/volo-sports/) | Pulls your Volo Sports leagues, schedule and results out of their undocumented API |
| [`local-routine`](skills/local-routine/) | Runs a prompt on a cron schedule, surfacing it in your next session once it comes due |
| [`refresh-calendar`](skills/refresh-calendar/) | Spots a calendar series that will need renewing and schedules a local routine for after it ends |
| [`executive-assistant`](skills/executive-assistant/) | Files mail, turns confirmations into calendar events, tells you about commitments when they matter, and learns from your corrections in a private git repo |
| [`ea-email`](skills/ea-email/) | The email domain for `executive-assistant`: triages unsorted Gmail by your playbook and proposes filters for rules that have proven stable |
| [`ea-calendar`](skills/ea-calendar/) | The calendar domain for `executive-assistant`: turns confirmations into events without duplicates and keeps the reminder ledger in step with your calendar |
| [`ea-chef`](skills/ea-chef/) | The meal-planning advisor for `executive-assistant`: saves recipes, turns a week of meals into a plan and a combined shopping list, and reminds you what's for dinner |
| [`remotion-scene-primitives`](skills/remotion-scene-primitives/) | A library of scene primitives, a house style and beat sheets for product teaser and launch videos in Remotion |
| [`keyboard-sounds`](skills/keyboard-sounds/) | Real recorded mechanical key sounds for any video, mixed with ffmpeg or played in Remotion |
| [`remotion-terminal-replay`](skills/remotion-terminal-replay/) | Records real terminal and Claude Code sessions in tmux with a human typing rhythm, scrubs them, and replays them frame-exact in Remotion |
| [`aptitude-contribution`](skills/aptitude-contribution/) | Turns aptitude findings on someone else's skill or CLAUDE.md into one small, measured PR draft, stopping before anything is posted |
| [`subagent-graph`](skills/subagent-graph/) | Takes a large change from research to production through a graph of subagents: parallel research, a PR-by-PR plan, implementers in their own worktrees with their own reviewers, measured gates, then merge and production smoke as far as you authorize |

---

## License

MIT — see [LICENSE](LICENSE).
