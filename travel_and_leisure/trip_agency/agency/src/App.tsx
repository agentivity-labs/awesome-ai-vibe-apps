import '@agentivity-labs/sdk-react/styles.css';
import { useEffect, useState } from 'react';
import { AgentivityProvider, useAgentivityClient } from '@agentivity-labs/sdk-react';
import { BASE_URL, TABLES, initials, type Row } from './agentivity';
import { SignIn, restore, signOut, type Adviser } from './SignIn';
import { House, Inbox, LifeBuoy, LogOut, Map, MessageSquarePlus, Plane, Sparkles, Users } from 'lucide-react';
import { PersonFace, TeamFaces } from './ui';
import Home from './screens/Home';
import ClientDetail from './screens/ClientDetail';
import TripDetail from './screens/TripDetail';
import { fullName, text } from './agentivity';
import { useRows } from './useRows';
import Requests from './screens/Requests';
import Clients from './screens/Clients';
import Trips from './screens/Trips';
import OnTheRoad from './screens/OnTheRoad';
import Team from './screens/Team';
import ConversationPage from './screens/ConversationPage';
import Ask from './screens/Ask';

type Screen = 'ask' | 'home' | 'requests' | 'clients' | 'trips' | 'road' | 'team';

const NAV: { key: Screen; label: string; Icon: typeof Inbox; dot?: boolean }[] = [
  { key: 'ask', label: 'Ask the team', Icon: MessageSquarePlus },
  { key: 'home', label: 'Today', Icon: House },
  { key: 'requests', label: 'Requests', Icon: Inbox, dot: true },
  { key: 'clients', label: 'Clients', Icon: Users },
  { key: 'trips', label: 'Trips', Icon: Map },
  { key: 'road', label: 'On the road', Icon: LifeBuoy, dot: true },
  { key: 'team', label: 'AI team', Icon: Sparkles },
];

export default function App() {
  return (
    <AgentivityProvider baseUrl={BASE_URL} waitNotice={false}>
      <Desk />
    </AgentivityProvider>
  );
}

function Desk() {
  const client = useAgentivityClient();
  const [me, setMe] = useState<Adviser>();
  const [checked, setChecked] = useState(false);
  useEffect(() => { restore(client).then(setMe).finally(() => setChecked(true)); }, [client]);
  if (!checked) return <div className="signin" />;
  if (!me) return <SignIn onIn={setMe} />;
  return <TeamFaces><Signed me={me} out={() => { void signOut(client); setMe(undefined); }} /></TeamFaces>;
}

function Signed({ me, out }: { me: Adviser; out: () => void }) {
  const [screen, setScreen] = useState<Screen>('ask');
  const [askFor, setAskFor] = useState<Row>();
  const [client, setClient] = useState<Row>();
  const [trip, setTrip] = useState<Row>();
  const [from, setFrom] = useState<Screen>('home');
  const [startedFor, setStartedFor] = useState<string>();
  const [talk, setTalk] = useState<{ executionId: string; client?: Row }>();
  const clients = useRows(TABLES.clients);
  const go = (s: Screen) => { setAskFor(undefined); setClient(undefined); setTrip(undefined); setTalk(undefined); setScreen(s); };
  const open = (c: Row) => { setTrip(undefined); setClient(c); setScreen('clients'); };
  const openTrip = (t: Row) => { setFrom(screen); setTalk(undefined); setTrip(t); };
  const openTalk = (executionId: string, c?: Row) => { setTrip(undefined); setTalk({ executionId, client: c }); };
  const names = Object.fromEntries((clients.rows ?? []).map((c) => [text(c.clientId), fullName(c)]));
  const plan = (c?: Row) => { clients.reload(); setClient(undefined); setTrip(undefined); setTalk(undefined); setAskFor(c); setScreen('ask'); };
  return (
    <div className="shell">
      <nav className="rail">
        <div className="logo" title="Trip Agency"><Plane size={18} /></div>
        {NAV.map(({ key, label, Icon, dot }) => (
          <button key={key} className={screen === key ? 'on' : ''} onClick={() => go(key)} title={label} aria-label={label}>
            <Icon size={18} strokeWidth={1.8} />
            {dot && <i className="dot" />}
          </button>
        ))}
        <div className="me" title={`${me.name}, travel adviser`}><PersonFace initials={initials(me.name)} size={36} /></div>
        <button className="out" onClick={out} title={`Sign out (${me.name})`} aria-label="Sign out"><LogOut size={17} strokeWidth={1.8} /></button>
      </nav>
      <main className="main">
        {talk && !trip && <ConversationPage key={talk.executionId} executionId={talk.executionId} client={talk.client} me={me} back={() => setTalk(undefined)} openTrip={openTrip} />}
        {trip && <TripDetail key={String(trip.id)} trip={trip} me={me} back={() => { setTrip(undefined); setScreen(from); }} openClient={open} />}
        {!trip && !talk && screen === 'ask' && clients.rows && <Ask key={text(askFor?.clientId)} me={me} clients={clients.rows} chosen={askFor} openTeam={() => go('team')}
          started={(c, executionId) => { setStartedFor(String(c.firstName ?? c.clientId)); openTalk(executionId, c); }} />}
        {!trip && !talk && screen === 'home' && <Home me={me} go={go} open={open} plan={plan} openTrip={openTrip} />}
        {!trip && !talk && screen === 'requests' && <Requests me={me} />}
        {!trip && !talk && screen === 'clients' && !client && <Clients open={open} />}
        {!trip && !talk && screen === 'clients' && client && <ClientDetail key={String(client.id)} c={client} back={() => setClient(undefined)} plan={plan} openTrip={openTrip} />}
        {!trip && !talk && screen === 'trips' && <Trips openTrip={openTrip} names={names} />}
        {!trip && !talk && screen === 'road' && <OnTheRoad me={me} openTrip={openTrip} />}
        {!trip && !talk && screen === 'team' && <Team openTrip={openTrip} openTalk={openTalk} />}
        {(screen !== 'ask' || trip || talk) && <footer className="note">Example data: names, prices and bookings are made up.</footer>}
        {startedFor && <div className="toast" onAnimationEnd={() => setStartedFor(undefined)}>The team is on it: answer its questions for {startedFor} here.</div>}
      </main>
    </div>
  );
}
