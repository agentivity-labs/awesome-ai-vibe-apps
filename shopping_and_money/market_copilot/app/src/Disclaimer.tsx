// The warning shown at launch: Market Copilot is a concept, not a tool to trade with. It closes only with "I understand".
import { useState } from 'react';

const KEY = 'mc.disclaimer.v1';
/** True when the warning should open at launch. */
export const mustWarn = () => localStorage.getItem(KEY) !== 'hidden';

export function Disclaimer({ onClose }: { onClose: () => void }) {
  const [hide, setHide] = useState(false);
  const accept = () => { if (hide) localStorage.setItem(KEY, 'hidden'); else localStorage.removeItem(KEY); onClose(); };
  return (
    <div className="modal-bg" role="dialog" aria-modal="true" aria-labelledby="mc-warn-title">
      <div className="pn modal warn">
        <div className="lbl or" style={{ fontWeight: 700, letterSpacing: '.6px' }}>BEFORE YOU START</div>
        <h2 id="mc-warn-title">Market Copilot is a concept. Do not use it to trade.</h2>
        <p>This app shows what a team of AI agents can do with one method, technical analysis on price charts. It is a demonstration, not a trading product.</p>
        <ul>
          <li><b>Do not use it to make any trading or investment decision.</b> Nothing in it is financial, investment, tax or legal advice, or a recommendation to buy, sell or hold any asset.</li>
          <li>The plans are produced automatically. They can be wrong, late or incomplete, and AI agents make mistakes.</li>
          <li>Prices come from a public Binance feed and may be delayed or inaccurate.</li>
          <li>Crypto-assets are very volatile. People who trade them can lose all the money they put in.</li>
          <li>Plans are paper trades only. The app places no order and connects to no exchange or bank account.</li>
          <li>Past results, including the replays in Analyses, say nothing reliable about future results.</li>
          <li>If you need advice about your money, talk to a licensed financial adviser.</li>
        </ul>
        <p className="lbl" style={{ fontSize: 12.5 }}>By continuing, you confirm that you understand this is a concept and that you will not use it to trade.</p>
        <label className="chk"><input type="checkbox" checked={hide} onChange={e => setHide(e.target.checked)} /> Do not show this next time</label>
        <div className="btn" style={{ cursor: 'pointer', marginTop: 14 }} onClick={accept}>I understand: this is a concept, not a trading tool</div>
      </div>
    </div>
  );
}
