---
title: tw-fuse-setup
description: "tw-fuse-setup, an agent skill for Claude Code, Codex or Cursor that adds tw-fuse to your project for you."
outline: false
---

<script setup>
import skill from '../../skills/tw-fuse-setup/SKILL.md?raw'
</script>

# tw-fuse-setup

Adds tw-fuse to your project for you.

- Installs tw-fuse and runs `init` with your library and CSS file filled in.
- Checks that your app root and CSS file are wired up.
- If your project already has a theme (MUI `createTheme`, antd `ConfigProvider`…), it stops and asks before moving anything.

<div class="skill-copy">
  <CopyButton :text="skill" label="Copy SKILL.md" />
  <span>Paste it into <code>.claude/skills/tw-fuse-setup/SKILL.md</code> (or your agent's skills folder). Or install all four with <code>npx skills add ngtrthvu3007/tw-fuse</code>.</span>
</div>

<details class="skill-full">
<summary>What your agent reads</summary>

<!--@include: ../../skills/tw-fuse-setup/SKILL.md{5,}-->

</details>
