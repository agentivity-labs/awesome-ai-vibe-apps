/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AGENTIVITY_BASE_URL?: string;
  readonly VITE_COACH_TEAM_ID?: string;
}

/** Whether this demo's server keeps an API key, and so asks the visitors of the demo (agentivity-key-server.ts). */
declare const __AGENTIVITY_DEMO__: boolean;

declare module 'three/addons/loaders/GLTFLoader.js';
