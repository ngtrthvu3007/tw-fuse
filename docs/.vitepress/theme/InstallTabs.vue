<script setup lang="ts">
// The install (and init) command for npm, pnpm, yarn or bun; the choice is shared by every copy on the page
import { computed, onMounted, ref } from 'vue'

const props = defineProps<{ init?: boolean }>()
const MANAGERS = {
  npm: { add: 'npm i tw-fuse', run: 'npx tw-fuse init' },
  pnpm: { add: 'pnpm add tw-fuse', run: 'pnpm exec tw-fuse init' },
  yarn: { add: 'yarn add tw-fuse', run: 'yarn tw-fuse init' },
  bun: { add: 'bun add tw-fuse', run: 'bunx tw-fuse init' },
} as const
type Manager = keyof typeof MANAGERS
const KEY = 'tw-fuse-pm'
const chosen = ref<Manager>('npm')

onMounted(() => {
  const saved = localStorage.getItem(KEY)
  if (saved && saved in MANAGERS) chosen.value = saved as Manager
  window.addEventListener('tw-fuse-pm', event => (chosen.value = (event as CustomEvent<Manager>).detail))
})
function pick(manager: Manager) {
  localStorage.setItem(KEY, manager)
  window.dispatchEvent(new CustomEvent('tw-fuse-pm', { detail: manager }))
}
const text = computed(() => {
  const { add, run } = MANAGERS[chosen.value]
  return props.init ? `${add}\n${run}` : add
})
</script>

<template>
  <div class="install-tabs">
    <div class="install-tabs-row" role="group" aria-label="Package manager">
      <button
        v-for="(_, name) in MANAGERS"
        :key="name"
        type="button"
        :aria-pressed="chosen === name"
        @click="pick(name)"
      >
        {{ name }}
      </button>
    </div>
    <div class="install-tabs-code">
      <pre><code>{{ text }}</code></pre>
      <CopyButton :text="init ? text.replace('\n', ' && ') : text" />
    </div>
  </div>
</template>
