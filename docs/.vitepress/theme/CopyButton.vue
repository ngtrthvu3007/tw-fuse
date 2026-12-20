<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ text: string; label?: string }>()
const status = ref('')

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text)
    status.value = 'Copied'
  } catch {
    status.value = 'Copy did not work here: select the text instead'
  }
  setTimeout(() => (status.value = ''), 1600)
}
</script>

<template>
  <button type="button" class="copy-button" @click="copy">
    <span aria-live="polite">{{ status || label || 'Copy' }}</span>
  </button>
</template>
