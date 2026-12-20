# Findings and fixes seen so far

Examples, not a menu. Start from what aptitude measured on this repo; use this to recognize a
pattern and avoid known traps.

| aptitude shows | typical fix | what to prove |
|---|---|---|
| A large SKILL.md section most sessions never need (`profile` by heading, `orphan-file`) | Move it word for word to `references/`, with a one-line "Read X before/when …" pointer at the step that needs it | Measured skill tokens per session by task; the reference opened on tasks that need it and not otherwise; outcomes unchanged |
| A long description, paid in every session's skill listing | Rewrite to what it covers and when to use it; keep the trigger phrases that matter | Listing tokens; should-trigger and near-miss trigger rates |
| Tool calls denied or permission prompts traced to one steering line (`needs-approval`, profile findings) | Rewrite the command so it doesn't need approval, or wrap it in one script | Denials per run before/after (replay old logs with `aptitude analyze`); outcomes unchanged |
| A path, script or target the steering names that no longer exists (`stale-ref`) | Fix or remove the reference | Failed calls on that line before/after |
| A file the skill never leads to (`orphan-file`) | Link it at the step that needs it, or flag it in the PR | Read rate on tasks that need it |
| The same rule in two places that load together (`duplicate`) | Keep one | Tokens; outcomes unchanged |
| Steering whose removal changes nothing (`run --without <file:line>`) | Remove it, citing the runs | Pass rate with and without, enough runs to be convincing |
| A skill that over- or under-triggers | Adjust the description or its examples | Trigger rates on should and should-not prompts |
| An environment variable scripts read that no doc mentions (`env-undocumented`) | Document it | Usually needs no runs; say so |

## Traps

- **The reference every task reads.** Moving material that most tasks need makes those
  sessions pay the body plus the whole reference. One split ended 3% worse on average: agents
  read the entire reference whenever they needed any one install command. Predict per task
  first; if most tasks need it, split by topic so each task reads only its part, or don't move
  it.
- **Split by topic.** When the moved material is several independent topics, use one file per
  topic. Tasks that need one still skip the others, so even they come out cheaper.
- **Sizes from a naive parser.** Headings inside code fences inflate section sizes. Use
  `aptitude profile` numbers, not a grep.
- **Description trims vs owner preferences.** Some maintainers tune descriptions with their own
  trigger evals or want every trigger phrase kept. Check before touching a description.
- **Translated or mirrored copies.** If the repo ships copies (locales, a Codex mirror, frozen
  overlays), follow its convention and say what you did with each.
