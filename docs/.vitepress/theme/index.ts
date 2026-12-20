import { h, nextTick, onMounted, watch } from 'vue'
import { useRoute } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import CopyButton from './CopyButton.vue'
import InstallTabs from './InstallTabs.vue'
import PageFeedback from './PageFeedback.vue'
import SiteFooter from './SiteFooter.vue'
import './style.css'
import './landing.css'

const REVEALED = '.p-readme section, .p-shot, .p-code, .p-box, .p-facts > div'

// Each block rises in once, as it scrolls into view
function reveal() {
  const observer = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in')
          observer.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.12 },
  )
  for (const element of document.querySelectorAll(REVEALED)) {
    element.classList.add('reveal')
    observer.observe(element)
  }
}

// The default theme, with one footer on every page (the default one shows only on pages without a sidebar)
export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'doc-after': () => h(PageFeedback),
      'layout-bottom': () => h(SiteFooter),
    }),
  enhanceApp({ app }: { app: import('vue').App }) {
    app.component('CopyButton', CopyButton)
    app.component('InstallTabs', InstallTabs)
    app.component('SiteFooter', SiteFooter)
  },
  setup() {
    const route = useRoute()
    onMounted(reveal)
    watch(
      () => route.path,
      () => nextTick(reveal),
    )
  },
}
