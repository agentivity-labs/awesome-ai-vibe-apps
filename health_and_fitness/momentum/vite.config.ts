import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { agentivityKeyServer } from './agentivity-key-server.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // The API key stays on this server: it asks the visitors of the demo (agentivity-key-server.ts).
  plugins: [react(), agentivityKeyServer(loadEnv(mode, process.cwd(), ''))],
}))
