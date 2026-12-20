---
description: "Agent skills for Claude Code, Codex, Cursor and any agent that reads SKILL.md, so it sets up and themes tw-fuse the way these docs describe."
---

# Coding agents

Using Claude Code, Codex, Cursor or another agent that reads `SKILL.md`? Give it these skills and it'll use tw-fuse
the way these docs describe: no hand-edited generated files, no guessed options.

## Install

```sh
npx skills add ngtrthvu3007/tw-fuse
```

(`skills` is a small CLI that copies skills into your agent's folder.)

Or download [the zip](https://ngtrthvu3007.github.io/tw-fuse/tw-fuse-skills.zip), or copy the folders in
[`skills/` on GitHub](https://github.com/ngtrthvu3007/tw-fuse/tree/main/skills), into your agent's skills folder
(`.claude/skills/` for Claude Code). Each skill page also has a copy button.

Then just ask your agent, for example "set up tw-fuse with MUI".

## The four skills

| Skill | What it does |
| --- | --- |
| [tw-fuse-setup](./skills/tw-fuse-setup) | Adds tw-fuse to your project, and asks first if you already have a theme |
| [tw-fuse-theme](./skills/tw-fuse-theme) | Changes colours, corners or fonts, then fixes what `generate` warns about |
| [tw-fuse-switch](./skills/tw-fuse-switch) | Moves you to another library and lists the files to rewrite |
| [tw-fuse-ui](./skills/tw-fuse-ui) | Writes UI that follows your theme in light and dark |

They read the docs of the tw-fuse version you have installed, so they stay correct when you update.
