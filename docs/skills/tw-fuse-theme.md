---
title: tw-fuse-theme
description: "tw-fuse-theme, an agent skill that changes colours, corners, fonts or motion the tw-fuse way."
outline: false
---

<script setup>
import skill from '../../skills/tw-fuse-theme/SKILL.md?raw'
</script>

# tw-fuse-theme

Changes colours, corners, fonts or motion the tw-fuse way.

- Edits `tw-fuse.config.ts`, never the generated files.
- Runs `generate` and fixes whatever it warns about.
- Explains when your exact colour had to become a darker shade.

<div class="skill-copy">
  <CopyButton :text="skill" label="Copy SKILL.md" />
  <span>Paste it into <code>.claude/skills/tw-fuse-theme/SKILL.md</code> (or your agent's skills folder). Or install all four with <code>npx skills add ngtrthvu3007/tw-fuse</code>.</span>
</div>

<details class="skill-full">
<summary>What your agent reads</summary>

<!--@include: ../../skills/tw-fuse-theme/SKILL.md{5,}-->

</details>
