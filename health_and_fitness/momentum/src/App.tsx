import '@agentivity-labs/sdk-react/styles.css';
import './app.css';
import { useMemo, useState } from 'react';
import { AgentivityProvider, ArtifactsThemeProvider, dark } from '@agentivity-labs/sdk-react';
import { CoachChat, type ChatContext } from './screens/CoachChat';
import { ExerciseDetail, FoodScreen, Home, PlanScreen, Progression, ProfileScreen, SessionRunner, Today, Welcome, type Nav, type Screen } from './screens/Screens';
import { useApp, type PlanExercise } from './plan';
import { COACH_TEAM_ID } from './config';

const baseUrl = import.meta.env.VITE_AGENTIVITY_BASE_URL;
// On a workspace that asks to sign in: a visitor of the demo, asked of this demo's server, which keeps the API key.
const demoVisitor = () => fetch('/agentivity/visitor', { method: 'POST' }).then((r) => r.json());
// The SDK's dark theme, in the violet of the app (a little brighter than on white, so it carries on black).
const theme = { ...dark, colors: { ...dark.colors, primary: '#8B70FF' }, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' };

// Right after a clone, nothing is configured yet: say what to do instead of a blank page.
export default function App() {
  if (!baseUrl || !COACH_TEAM_ID) return <Setup missing={!baseUrl ? 'VITE_AGENTIVITY_BASE_URL' : 'VITE_COACH_TEAM_ID'} />;
  return <Momentum />;
}

function Setup({ missing }: { missing: string }) {
  return (
    <div className="stage">
      <main className="phone">
        <div id="app" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 14, justifyContent: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 26 }}>Almost there.</h1>
          <p style={{ margin: 0, opacity: 0.8 }}>
            Momentum needs your Agentivity workspace and its coach team. <code>{missing}</code> is empty.
          </p>
          <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6, opacity: 0.9 }}>
            <li>Import <code>agentivity/momentum-coaches.template.json</code> into your workspace.</li>
            <li>Copy <code>.env.example</code> to <code>.env.local</code>, with the workspace URL and the team&apos;s ID.</li>
            <li>Stop <code>npm run dev</code> and start it again.</li>
          </ol>
          <p style={{ margin: 0, opacity: 0.7, fontSize: 14 }}>The steps are in this app&apos;s README.</p>
        </div>
      </main>
    </div>
  );
}

function Momentum() {
  const app = useApp();
  const [begun, setBegun] = useState(false);
  // The first plan arrives while the coach is still talking: the person leaves the chat when they choose.
  const [landed, setLanded] = useState(false);
  const [screen, setScreen] = useState<Screen>('home');
  const [arg, setArg] = useState<string>();
  const [detail, setDetail] = useState<{ exercise: PlanExercise; back: Screen }>();
  const [chat, setChat] = useState<ChatContext>();

  const nav = useMemo<Nav>(
    () => ({
      to: (s, a) => {
        setChat(undefined);
        setScreen(s);
        setArg(a);
      },
      chat: setChat,
      show: (e) => {
        setDetail(e);
        setScreen('exercise');
      },
    }),
    [],
  );

  // Before a plan exists, the app is the conversation: there is nothing to look at yet.
  const noPlan = !app.plan;
  const inChat = chat !== undefined || (begun && !landed);

  const body = () => {
    if (noPlan) return <Welcome onBegin={() => setBegun(true)} />;
    if (screen === 'exercise' && detail) return <ExerciseDetail exercise={detail.exercise} onBack={() => setScreen(detail.back)} nav={nav} />;
    if (screen === 'today' && arg) return <Today day={arg} nav={nav} />;
    if (screen === 'session') return <SessionRunner nav={nav} />;
    if (screen === 'plan') return <PlanScreen key={arg} nav={nav} start={arg} />;
    if (screen === 'food') return <FoodScreen nav={nav} />;
    if (screen === 'prog') return <Progression nav={nav} />;
    if (screen === 'profile') return <ProfileScreen nav={nav} />;
    return <Home nav={nav} />;
  };

  return (
    <AgentivityProvider baseUrl={baseUrl} getDemoVisitor={__AGENTIVITY_DEMO__ ? demoVisitor : undefined} waitNotice={false}>
      <ArtifactsThemeProvider theme={theme}>
        <div className="stage">
          <main className="phone">
            <div id="app">
              {!inChat && <div key={`${screen}-${arg ?? ''}`} className="view">{body()}</div>}
              {/* The conversation stays alive while the other screens are open. */}
              <div className="chatlayer" hidden={!inChat}>
                <CoachChat context={chat ?? {}} canGoBack={!noPlan} onBack={() => {
                    setLanded(true);
                    setChat(undefined);
                  }} />
              </div>
            </div>
          </main>
          <p className="note">A demo of what a VibeApp can do, built with Agentivity. It is not a coaching or medical service, and it cannot be used as is to sell one.</p>
        </div>
      </ArtifactsThemeProvider>
    </AgentivityProvider>
  );
}
