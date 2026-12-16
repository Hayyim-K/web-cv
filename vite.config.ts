import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' keeps the build portable: GitHub Pages, Vercel or any folder.
export default defineConfig({
  base: './',
  plugins: [react()],
})
