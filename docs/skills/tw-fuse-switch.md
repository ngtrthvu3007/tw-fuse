---
title: tw-fuse-switch
description: "tw-fuse-switch, an agent skill that moves you from one UI library to another and keeps your theme."
outline: false
---

<script setup>
import skill from '../../skills/tw-fuse-switch/SKILL.md?raw'
</script>

# tw-fuse-switch

Moves you from one UI library to another and keeps your theme.

- Changes `library` and moves the settings that still make sense.
- Lets `generate` swap the packages.
- Lists the files that still use the old library and asks before rewriting them.

<div class="skill-copy">
  <CopyButton :text="skill" label="Copy SKILL.md" />
  <span>Paste it into <code>.claude/skills/tw-fuse-switch/SKILL.md</code> (or your agent's skills folder). Or install all four with <code>npx skills add ngtrthvu3007/tw-fuse</code>.</span>
</div>

<details class="skill-full">
<summary>What your agent reads</summary>

<!--@include: ../../skills/tw-fuse-switch/SKILL.md{5,}-->

</details>
