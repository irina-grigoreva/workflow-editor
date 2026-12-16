import { createWorkflowEditor, type WorkflowTheme as Theme } from './workflowEditor'

const KEY = 'workflow-editor-theme'
const host = document.getElementById('editor') as HTMLElement
const toggle = document.getElementById('theme') as HTMLButtonElement
const label = toggle.querySelector('.theme__label') as HTMLElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

// Dark by default; a saved choice wins.
const saved = localStorage.getItem(KEY)
let theme: Theme = saved === 'light' || saved === 'dark' ? saved : 'dark'

const scene = createWorkflowEditor(host, { still: reduced, theme })

function show(next: Theme) {
  theme = next
  document.documentElement.dataset.theme = next
  document.documentElement.style.colorScheme = next
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'light' ? '#ffffff' : '#061226')
  toggle.setAttribute('aria-checked', String(next === 'light'))
  toggle.setAttribute('aria-label', next === 'light' ? 'Switch to the dark scene' : 'Switch to the light scene')
  label.textContent = next === 'light' ? 'Light' : 'Dark'
  scene.setTheme(next)
}
show(theme)
toggle.addEventListener('click', () => {
  const next: Theme = theme === 'dark' ? 'light' : 'dark'
  localStorage.setItem(KEY, next)
  show(next)
})

scene.play()
document.addEventListener('visibilitychange', () => (document.hidden ? scene.pause() : scene.play()))
addEventListener('pagehide', () => scene.dispose())
