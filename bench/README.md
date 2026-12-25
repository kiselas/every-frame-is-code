# Benchmark: the same film with the kit and without it

Every new model draws better on its own. This benchmark shows what the kit still adds, and which chapters a model no longer needs. It gives the same film tasks to the same agent twice, once with the kit and once without, renders both results with the same renderer and puts them side by side.

Run it when a new model comes out, and before a release that changes the chapters.

## Run it

You need what the renderer needs (Node 20+, Chrome, FFmpeg, `npm ci` in `render/`) and the [Claude Code](https://claude.com/claude-code) CLI signed in.

```bash
node bench/run.mjs --models sonnet --prompts logo-sting     # a pilot: 2 films, one task
node bench/run.mjs --models sonnet                          # all ten tasks: 20 films
node bench/run.mjs --models sonnet,opus --run 2027-01       # two models in one report
node bench/run.mjs --models sonnet --arms bare,kit,kit-no-style   # with an ablation
```

The report is `bench/results/<run>/index.html`. Open it in a browser. A run with the same `--run` name resumes: finished films are not made again, so you can add a model, a task or an arm to an existing report.

One film costs an agent 10 to 30 minutes. `--budget` (default 5 USD) and `--timeout` (default 45 minutes) stop one that runs away. Two agents work at once; `--jobs` changes that.

## What is compared

An **arm** is what the agent finds in its folder. [arms.json](arms.json) lists them:

| Arm | The agent gets |
|---|---|
| `bare` | the renderer, the contact sheet, the still tool, and the page contract in the task |
| `kit` | the skill exactly as [scripts/pack-skill.sh](../scripts/pack-skill.sh) ships it, and one line that says to use it |
| `kit-no-style` | the kit without chapters 03 and 04: is the model's own taste as good by now? |
| `kit-tools-only` | the runtime and the tools, and no numbered chapter except the agent brief |

The last two are **ablations**: a kit with some files removed. If films from an ablation are as good as films from the whole kit, the removed chapters no longer earn their place in the agent's context. Add your own with an `exclude` list of globs; a leading `!` keeps a file.

The task is the same for every arm: a short request a person would type, then the size, the length and how the page is rendered. [prompts.json](prompts.json) holds the ten tasks. Each names the chapters it exercises, so a weak result points at a chapter.

Both arms can render their film and look at it. The benchmark measures what the kit's knowledge and runtime add, and both arms have the same eyes.

## What is measured

The harness renders `film/film.html` itself and does not trust the agent's own render. From the video it reads:

| Number | What it means |
|---|---|
| Films that rendered | the page kept the contract and drew without an error |
| Right size and length | the frame and the duration the task asked for |
| Has sound | where the task asked for it |
| Opens in motion | the picture changes within the first 0.3 s |
| Time with nothing moving, dead stretches | the same test as `render/qa.mjs`: under 0.1% of pixels change in half a second |
| Hard cuts | whole-frame jumps between two frames |
| Dark, dark blue | share of the picture under 22% luminance, and the part of it that is blue: the default look the kit was written against |
| Hue families | of 12 hue sectors, how many hold at least 4% of the saturated area |
| Colour change inside a film | mean distance between the palettes of twelve frames |
| Films look alike across tasks | 1 minus the mean distance between the palettes of films for different tasks. A model that paints every task the same way scores near 1 |
| Cost, minutes, turns | what the agent spent |

These numbers describe a film. They do not say which one is better. For that the page hides the names of the arms and asks you to pick a film for every task; the names appear after your pick, and the summary counts your votes. **Copy my votes** gives them as JSON.

## How the two arms are kept apart

- The agent works in a folder in the system temp directory, never inside this repository, so an agent without the kit cannot find it.
- It runs with `--safe-mode`: your own skills, instructions, plugins and MCP servers are off in both arms.
- The kit is packed from the last commit. Uncommitted changes are not in it; the run says so.

The agent may edit files in its folder and run `node`, `bash`, `ffmpeg`, `python` and a few file commands without asking; every other command is refused. That is enough to run any code it writes, so run the benchmark on a machine where that is acceptable.

## Files

| File | What it does |
|---|---|
| [run.mjs](run.mjs) | prepares a folder per film, starts the agent, keeps the film, measures it, builds the page |
| [measure.mjs](measure.mjs) | renders and measures; `node bench/measure.mjs bench/results/<run>` measures a finished run again |
| [page.mjs](page.mjs) | builds `index.html`; `node bench/page.mjs bench/results/<run>` rebuilds it |
| [lib.mjs](lib.mjs) | the pure part, tested by `node --test bench/test/bench.test.mjs` |

`bench/results/` is git-ignored. To publish a run, render it with `--final` and copy its folder to where the page is served.

## Limits

- One film per task and arm. Agents vary from run to run, so a difference on one task is an anecdote; read the summary over all ten, and repeat a run under a second `--run` name before you delete a chapter.
- Only the Claude Code CLI is wired in. Another agent needs one function in `run.mjs` that returns its command line and reads its result.
- The numbers cannot see taste, legibility or whether the film explains anything. Vote.
