import { defineConfig } from 'vite'

// base keeps asset paths correct on GitHub Pages (/workflow-editor/)
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/workflow-editor/' : '/',
})
