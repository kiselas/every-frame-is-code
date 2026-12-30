# For agents

This repository is a kit that draws films with code, packaged as a skill.

**Before the first answer about a film, a sketch or a style**, read:

1. [CATALOG.md](CATALOG.md): everything the kit can draw, and who fits where. Propose from it at once. Do not go through the code to find out whether a style or a character exists.
2. [00-agent-brief.md](00-agent-brief.md): the mandatory rules.
3. [SKILL.md](SKILL.md): which chapter the task needs. Read that chapter before you write a spec.

Then show the plot, and build after the person has agreed.

**When you change the kit:**

- After a new character, place, move, pack or block run `node render/catalog.mjs`, and update the chapter. A new block needs a row in `BLOCKS` of `render/catalog.mjs`.
- Checks and rules for drawing code: [CONTRIBUTING.md](CONTRIBUTING.md).
- The newest state may be on a branch and not in `main`: look at the open pull requests before you say that something is missing.
