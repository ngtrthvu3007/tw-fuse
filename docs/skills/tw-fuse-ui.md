---
title: tw-fuse-ui
description: "tw-fuse-ui, an agent skill that writes components that follow your theme, in light and dark."
outline: false
---

<script setup>
import skill from '../../skills/tw-fuse-ui/SKILL.md?raw'
</script>

# tw-fuse-ui

Writes components that follow your theme, in light and dark.

- Uses classes like `bg-primary` instead of hard-coded colours.
- Uses the library's own variants instead of overriding them.
- Reads theme values in JavaScript with `useToken()` when it needs them.

<div class="skill-copy">
  <CopyButton :text="skill" label="Copy SKILL.md" />
  <span>Paste it into <code>.claude/skills/tw-fuse-ui/SKILL.md</code> (or your agent's skills folder). Or install all four with <code>npx skills add ngtrthvu3007/tw-fuse</code>.</span>
</div>

<details class="skill-full">
<summary>What your agent reads</summary>

<!--@include: ../../skills/tw-fuse-ui/SKILL.md{5,}-->

</details>
