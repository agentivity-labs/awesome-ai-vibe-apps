import '@agentivity-labs/sdk-react/styles.css';
import { useState } from 'react';
import { AgentivityProvider } from '@agentivity-labs/sdk-react';
import { BASE_URL, text, type Row } from './agentivity';
import { DEMO, DEMO_SHOPPER } from './demo';
import { DemoChat } from './DemoChat';
import { Welcome, guest, type Shopper } from './SignIn';
import { ShopChat } from './ShopChat';
import { useSaved } from './saved';
import { useTalks } from './searches';
import { Nav, type Tab } from './ui';
import { useSearch } from './useSearch';
import Assistant from './screens/Assistant';
import Searches, { useSummaries } from './screens/Searches';
import Results from './screens/Results';
import Product from './screens/Product';
import Compare from './screens/Compare';
import SavedScreen from './screens/SavedScreen';
import TeamScreen from './screens/TeamScreen';
import { TeamFaces } from './team';

// No accounts: each phone is an anonymous visitor of the workspace, which this app's small server asks for with the key it keeps
// (agentivity-key-server.ts). The page never sees the key.
const newVisitor = () => fetch('/agentivity/visitor', { method: 'POST' }).then((r) => r.json());
declare const __AGENTIVITY_DEMO__: boolean;
const GUESTS = __AGENTIVITY_DEMO__;

export default function App() {
  return (
    <AgentivityProvider baseUrl={BASE_URL || 'https://demo.invalid'} getDemoVisitor={GUESTS && !DEMO ? newVisitor : undefined} waitNotice={false}>
      <TeamFaces>
        <Door />
      </TeamFaces>
    </AgentivityProvider>
  );
}

function Door() {
  const STARTED = 'shopping-lab.started';
  const [me, setMe] = useState<Shopper | undefined>(() => (localStorage.getItem(STARTED) ? (DEMO ? DEMO_SHOPPER : guest()) : undefined));
  if (!me) return <Welcome onIn={() => { localStorage.setItem(STARTED, '1'); setMe(DEMO ? DEMO_SHOPPER : guest()); }} />;
  return <Signed me={me} />;
}

/** What is open over the tabs: a conversation, a search's results, a product, a comparison. */
type View =
  | { kind: 'chat'; executionId?: string; first?: string }
  | { kind: 'results'; searchId: string }
  | { kind: 'product'; searchId: string; productId: number }
  | { kind: 'compare'; searchId: string; ids?: number[] };

function Signed({ me }: { me: Shopper }) {
  const [tab, setTab] = useState<Tab>('assistant');
  const [stack, setStack] = useState<View[]>([]);
  const { talks, reload } = useTalks(me);
  const summaries = useSummaries(talks);
  const saved = useSaved(me);
  const view = stack[stack.length - 1];
  const push = (v: View) => setStack((s) => [...s, v]);
  const back = () => setStack((s) => s.slice(0, -1));
  const go = (t: Tab) => { setStack([]); setTab(t); if (t === 'saved') saved.reload(); };
  const talkOf = (searchId: string) => talks?.find((t) => t.searchId === searchId);
  const last = summaries?.find((s) => s.top);

  return (
    <div className="app">
      {!view && tab === 'assistant' && <Assistant me={me} last={last} ask={(said) => push({ kind: 'chat', first: said })} openResults={(id) => push({ kind: 'results', searchId: id })} />}
      {!view && tab === 'searches' && <Searches talks={talks} summaries={summaries} openTalk={(id) => push({ kind: 'chat', executionId: id })} openResults={(id) => push({ kind: 'results', searchId: id })} />}
      {!view && tab === 'saved' && <SavedScreen saved={saved} openSaved={(r) => push({ kind: 'product', searchId: text(r.search_id), productId: Number(r.product_id) })} compare={(searchId, ids) => push({ kind: 'compare', searchId, ids })} />}
      {!view && tab === 'team' && <TeamScreen />}

      {view?.kind === 'chat' && DEMO && <DemoChat key={view.executionId ?? 'new'} executionId={view.executionId} first={view.first} back={back} openResults={(id) => push({ kind: 'results', searchId: id })} />}
      {view?.kind === 'chat' && !DEMO && (
        <ShopChat key={view.executionId ?? `new:${view.first}`} executionId={view.executionId} first={view.first} back={() => { back(); void reload(); }}
          started={(id) => setStack((s) => s.map((v) => (v === view ? { kind: 'chat', executionId: id } : v)))}
          openResults={(id) => push({ kind: 'results', searchId: id })} />
      )}
      {view?.kind === 'results' && (
        <Results key={view.searchId} searchId={view.searchId} back={back}
          openProduct={(p) => push({ kind: 'product', searchId: view.searchId, productId: p.id })}
          openCompare={() => push({ kind: 'compare', searchId: view.searchId })}
          openTalk={talkOf(view.searchId) ? () => push({ kind: 'chat', executionId: talkOf(view.searchId)!.executionId }) : undefined} />
      )}
      {view?.kind === 'product' && <ProductPage key={view.productId} searchId={view.searchId} productId={view.productId} saved={saved} back={back}
        compare={(ids) => push({ kind: 'compare', searchId: view.searchId, ids })} />}
      {view?.kind === 'compare' && <Compare searchId={view.searchId} ids={view.ids} back={back} openProduct={(p: Row) => push({ kind: 'product', searchId: view.searchId, productId: p.id })} />}

      {(!view || view.kind === 'results' || view.kind === 'compare') && <Nav on={view ? undefined : tab} go={go} />}
    </div>
  );
}

/** A product read from its search, so a saved product opens as it is now. */
function ProductPage({ searchId, productId, saved, back, compare }: { searchId: string; productId: number; saved: ReturnType<typeof useSaved>; back: () => void; compare: (ids?: number[]) => void }) {
  const { search, products, loaded } = useSearch(searchId);
  const p = products?.find((x) => x.id === productId);
  if (!p) return <div className="scroll"><p className="empty">{loaded ? 'This product is no longer in the search.' : 'Reading the product…'}</p><button className="btn ghost" onClick={back}>Back</button></div>;
  return <Product product={p} search={search} saved={saved} back={back} openCompare={() => compare()} />;
}
