# Research: fanning out

Research agents are read-only. Give them a clean checkout to work from:
`git worktree add --detach /tmp/<repo>-<topic> origin/<default>`. Scratch files go under
`/tmp/<topic>/`, never in the repo.

## Choosing lenses

Each lens is a question one agent can answer alone. Write a shared `BRIEF.md` with the context,
the proposal and the owner's constraints. Each agent reads the brief and adds only its own lens.

| Purpose | Lenses that worked |
|---|---|
| Find what to cut or simplify | one per area of the codebase (site, design system, backend, data, tests and CI) |
| Is there a library for this? | one per area, told to prefer platform built-ins and to answer "not worth it" when the hand-rolled code is smaller |
| Gain confidence in a design | **code fit**, **prior art** (web, with citations), **experiment** (a cheap real measurement), **adversarial** (try to break the design, then score the alternatives), **prototype** (build it and look at it) |
| Performance | one agent that measures before it suggests anything, prototypes the top options, and reverts its edits |

The adversarial and experiment lenses are the ones that change decisions. In one run, the
adversarial review scored the proposal last of seven options. The experiment then showed that
a variant of the proposal ("the tool marks a default, the model only overrides") beat every
other option. Neither result alone would have been enough.

## The brief to each research agent

- The checkout path, the brief path, and the report path: `/tmp/<topic>/<lens>.md`, ~200 lines.
- "Read-only. Don't edit the checkout. Scratch code goes in `/tmp/<topic>/<lens>/`."
- What to report: findings ranked by value, each with a file:line citation, then a verdict, then
  the concrete design changes it would make.
- "Be honest about where the proposal is weak, and where the current code is already good."
- Reply format: a ten-line summary. The detail stays in the file.

## Synthesizing

1. Lead with what the lenses agree on. Agreement between independent lenses is the strongest
   evidence you have.
2. For each disagreement, say which evidence would settle it. An experiment usually beats an
   opinion.
3. Turn the result into a design with the fixes the lenses found folded in, and name what is
   still unproven.
4. Put the decisions only the owner can make to them as a few options, each with a
   recommendation.
