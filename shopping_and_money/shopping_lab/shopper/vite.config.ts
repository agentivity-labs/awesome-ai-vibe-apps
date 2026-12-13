import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { agentivityKeyServer } from './agentivity-key-server.ts'

// No accounts: shoppers are guests. The API key stays on this server, which asks the workspace for a visitor for each phone
// (agentivity-key-server.ts); the page never sees it.
export default defineConfig(({ mode }) => ({
  plugins: [react(), agentivityKeyServer(loadEnv(mode, process.cwd(), ''))],
}))
