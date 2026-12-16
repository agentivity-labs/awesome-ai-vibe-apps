import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { agentivityKeyServer } from './agentivity-key-server.ts'

// The API key stays on this server, which asks the workspace for an anonymous visitor per page (agentivity-key-server.ts).
export default defineConfig(({ mode }) => ({
  plugins: [react(), agentivityKeyServer(loadEnv(mode, process.cwd(), ''))],
}))
