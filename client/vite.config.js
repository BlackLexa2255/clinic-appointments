import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // На GitHub Pages сайт открывается из папки /clinic-appointments/, локально и в Docker – из корня
  base: process.env.VITE_BASE || '/',
  // В разработке запросы /api передаются серверу Express на порту 3000
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
