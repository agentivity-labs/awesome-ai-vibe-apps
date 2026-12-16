import '@agentivity-labs/sdk-react/styles.css';
import { useState } from 'react';
import { AgentivityProvider } from '@agentivity-labs/sdk-react';
import { Sidebar } from './layout/Sidebar';
import { AnalyzeView } from './views/analyze/AnalyzeView';
import { LibraryView } from './views/library/LibraryView';
import { SourcesView } from './views/sources/SourcesView';
import { CatalogView } from './views/catalog/CatalogView';
import { TeamView } from './views/team/TeamView';
import { BASE_URL, CONNECTED, newVisitor, type CubeAnalysis } from './lib/cube';
import './App.css';

function App() {
  const [activeView, setActiveView] = useState('analyse');
  const [open, setOpen] = useState<CubeAnalysis | null>(null);
  const [saved, setSaved] = useState(0);

  function openAnalysis(a: CubeAnalysis) {
    setOpen(a);
    setActiveView('analyse');
  }

  // Analyze stays mounted, so that a question at work keeps going while another screen is open.
  return (
    <AgentivityProvider baseUrl={BASE_URL || 'https://demo.invalid'} getDemoVisitor={CONNECTED ? newVisitor : undefined} waitNotice={false}>
      <div className="shell">
        <Sidebar activeView={activeView} onSelect={setActiveView} />
        <div className="main">
          <div style={{ display: activeView === 'analyse' ? 'contents' : 'none' }}>
            <AnalyzeView open={open} onOpened={() => setOpen(null)} onSaved={() => setSaved((n) => n + 1)} />
          </div>
          {activeView === 'library' && <LibraryView version={saved} onOpen={openAnalysis} onNewSession={() => setActiveView('analyse')} />}
          {activeView === 'sources' && <SourcesView />}
          {activeView === 'catalog' && <CatalogView />}
          {activeView === 'team' && <TeamView />}
        </div>
      </div>
    </AgentivityProvider>
  );
}

export default App;
