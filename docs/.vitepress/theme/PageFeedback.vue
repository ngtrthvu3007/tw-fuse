<script setup lang="ts">
// At the end of every doc page: an invitation to report, with the page already named in the issue
import { computed } from 'vue'
import { useData } from 'vitepress'

const { page } = useData()
const href = computed(() => {
  const url = `https://ngtrthvu3007.github.io/tw-fuse/${page.value.relativePath.replace(/(index)?\.md$/, '')}`
  const title = `Docs: ${page.value.title}`
  const body = `Page: ${url}\n\nWhat's wrong or unclear:\n`
  return `https://github.com/ngtrthvu3007/tw-fuse/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
})
</script>

<template>
  <aside class="page-feedback" aria-label="Feedback">
    <p><strong>Something wrong or unclear on this page?</strong> Open an issue. It takes a minute and helps a lot.</p>
    <a class="page-feedback-button" :href="href">Open an issue</a>
  </aside>
</template>
