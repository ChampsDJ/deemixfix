import { ref, watch } from '@vue/composition-api'

// Their colors are in src/styles/css/themes.css
export const THEMES = [
  { id: 'dark', name: 'Dark' },
  { id: 'light', name: 'Light' },
  { id: 'ocean', name: 'Ocean' },
  { id: 'forest', name: 'Forest' },
  { id: 'cocoa', name: 'Cocoa' },
  { id: 'berry', name: 'Berry' },
  { id: 'sky', name: 'Sky' },
  { id: 'peach', name: 'Peach' }
]

// public/index.ejs has already picked the stored theme, or a valid one instead
const currentTheme = ref(document.documentElement.dataset.theme || THEMES[0].id)

watch(currentTheme, newTheme => {
  window.localStorage.setItem('selectedTheme', newTheme)
  document.documentElement.dataset.theme = newTheme
}, { immediate: false })

export const useTheme = () => ({
  THEMES,
  currentTheme
})
