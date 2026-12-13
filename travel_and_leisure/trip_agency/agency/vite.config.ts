import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// No server of its own: the advisers sign in to the workspace and the app speaks to it directly.
export default defineConfig({
  plugins: [react()],
})
