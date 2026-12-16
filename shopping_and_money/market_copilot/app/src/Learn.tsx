// "Start here": chart reading in plain words, for people who have never read one. Technical analysis only.
import { Team } from './team';

const ORANGE = '#d9773f', LIGHT = '#ecebe8';

function CandleDrawing() {
  return (
    <svg viewBox="0 0 300 170" width="100%" style={{ maxWidth: 320 }}>
      <line x1={70} x2={70} y1={14} y2={156} stroke="#8f8e8b" strokeWidth={2} />
      <rect x={52} y={44} width={36} height={80} rx={3} fill={LIGHT} />
      <line x1={210} x2={210} y1={14} y2={156} stroke="#9c5a33" strokeWidth={2} />
      <rect x={192} y={44} width={36} height={80} rx={3} fill={ORANGE} />
      {[['High', 14], ['Close', 44], ['Open', 124], ['Low', 156]].map(([t, y]) => <text key={'a' + t} x={96} y={Number(y) + 4} fill="#bdbdbd" fontSize={11}>{t}</text>)}
      {[['High', 14], ['Open', 44], ['Close', 124], ['Low', 156]].map(([t, y]) => <text key={'b' + t} x={236} y={Number(y) + 4} fill="#bdbdbd" fontSize={11}>{t}</text>)}
      <text x={40} y={168} fill="#8c8c8c" fontSize={10}>price went up</text>
      <text x={178} y={168} fill="#8c8c8c" fontSize={10}>price went down</text>
    </svg>
  );
}

function PlanDrawing() {
  return (
    <svg viewBox="0 0 320 170" width="100%" style={{ maxWidth: 340 }}>
      {[30, 50, 40, 62, 75, 70, 92, 88, 104, 118].map((y, i) => <rect key={i} x={10 + i * 13} y={y} width={8} height={14} rx={1.5} fill={i % 3 ? ORANGE : LIGHT} />)}
      <rect x={160} y={30} width={150} height={22} fill="rgba(214,96,80,.18)" stroke="rgba(214,96,80,.75)" />
      <rect x={160} y={52} width={150} height={92} fill="rgba(122,184,140,.16)" stroke="rgba(122,184,140,.7)" />
      <rect x={60} y={46} width={100} height={12} fill="rgba(217,119,63,.16)" stroke={ORANGE} />
      <line x1={160} x2={310} y1={52} y2={52} stroke={LIGHT} strokeWidth={1.5} />
      <polyline points="140,124 172,52 296,134" fill="none" stroke={LIGHT} strokeDasharray="4 4" />
      <text x={240} y={44} fill="#ef9a8c" fontSize={10}>Stop: −1 R</text>
      <text x={226} y={138} fill="#9fd3ae" fontSize={10}>Target: +3 R</text>
      <text x={64} y={42} fill={ORANGE} fontSize={10}>Sell zone</text>
    </svg>
  );
}

export function Learn({ open }: { open: () => void }) {
  const parts: { t: string; p: React.ReactNode }[] = [
    { t: '1. A candle is one period of trading', p: <>
      <p>Each candle on the chart covers one period: four hours, one day or one week, depending on the button you pick (4H, 1D, 1W). It shows four prices: where the period <b>opened</b>, where it <b>closed</b>, the <b>highest</b> and the <b>lowest</b> price reached.</p>
      <p>Here, a light candle closed higher than it opened (the price went up). An orange candle closed lower (the price went down). The thin lines above and below are the extremes, called wicks or tails.</p>
      <CandleDrawing /></> },
    { t: '2. The trend: where the price is heading', p: <>
      <p>One candle says little. Many candles together show a direction: going up, going down, or moving sideways. The app measures it by comparing the price with its average over the last 50 and 200 candles (the thin line on the chart is the 50-candle average).</p>
      <p>It does this on three timeframes: weekly, daily and 4-hour. When all three point the same way, the direction is more reliable. The copilot follows the trend: it does not bet against it unless you ask for the other scenario.</p></> },
    { t: '3. Support and resistance: prices the market remembers', p: <>
      <p>Some prices stop the market again and again. A <b>resistance</b> is a level where sellers stepped in several times and the price turned back down. A <b>support</b> is where buyers stepped in and the price turned back up.</p>
      <p>The app finds them by counting how many times the price turned around in the same zone over the last 120 candles. They appear as boxes on the chart: orange for the zone of the plan, grey for the level on the other side.</p></> },
    { t: '4. Three gauges, in one line each', p: <ul>
      <li><b>RSI</b>: how fast the price moved lately, from 0 to 100. Under 30, it fell fast and often bounces; over 70, it rose fast and often dips.</li>
      <li><b>MACD</b>: whether the move is speeding up or slowing down.</li>
      <li><b>ATR</b> (average range): how much the price usually moves in one candle. It sets how far the stop is, so a quiet market gets a tight stop and a wild one a wider stop.</li></ul> },
    { t: '5. A plan: zone, signal, stop, target', p: <>
      <p>The copilot never says "buy now" or "sell now". It writes a plan that waits for the price to come to a good place:</p>
      <ul>
        <li><b>The zone</b>: where to act, usually a support or resistance in the direction of the trend.</li>
        <li><b>The signal</b>: a candle that touches the zone and closes back away from it. It shows the level held again.</li>
        <li><b>The stop</b>: the price where the idea is proven wrong. You leave with a small loss decided in advance.</li>
        <li><b>The target</b>: where to take the gain, usually just before the next level.</li>
      </ul>
      <p>On the chart, the plan is drawn as a position: the <span style={{ color: '#9fd3ae' }}>green box</span> is what it can gain, the <span style={{ color: '#ef9a8c' }}>red box</span> what it can lose, and the dashed arrow the path it expects.</p>
      <PlanDrawing />
      <p><b>Short</b> means betting on a fall (sell first, buy back lower). <b>Long</b> means betting on a rise. In this app, nothing is ever bought or sold: plans are paper trades.</p></> },
    { t: '6. R: counting results honestly', p: <>
      <p>R is what the stop risks. A plan that hits its stop counts <b>−1 R</b>. A plan with a reward/risk of 3 that reaches its target counts <b>+3 R</b>. With plans like that, you can be wrong more often than right and still come out ahead: 4 losses (−4 R) and 2 wins (+6 R) make +2 R.</p>
      <p>The Analyses screen counts every saved plan this way, and can replay the copilot on past dates to see how its method would have done.</p></> },
    { t: '7. Who does what in the app', p: <><Team /><ul>
      <li>The numbers (trend, levels, RSI, stop, target) come from a <b>fixed script</b> on real Binance candles. The same candles always give the same numbers.</li>
      <li>The <b>desk</b> is a team of AI agents: the Copilot talks to you, the Market Reader reads the candles through that script, the Setup Builder writes the plan, the Scanner looks at other coins, and the Skeptic checks every claim against the numbers.</li>
      <li>The desk reads charts only. News, fundamentals or sentiment would be other desks, with their own methods.</li></ul></> },
    { t: '8. What this app is not', p: <p>It is not financial advice and it does not trade. Chart reading gives probabilities, never certainties: a good plan can still hit its stop. The point is to learn a method, test it on paper, and keep an honest record.</p> },
  ];
  return (
    <div className="view on"><div className="col learn" style={{ overflow: 'auto' }}>
      <div className="pn intro">
        <div className="lbl">Start here · 5 minutes</div>
        <h2>Reading a price chart, for people who never have</h2>
        <p>Market Copilot reads crypto charts the way a technical analyst does, and explains what it sees in plain words. This page gives you the few ideas you need to follow it. No maths, no jargon without an explanation.</p>
        <div className="btn" style={{ cursor: 'pointer', display: 'inline-block', padding: '10px 18px' }} onClick={open}>Open the Bitcoin chart</div>
      </div>
      <div className="learn-grid">{parts.map(x => <div className="pn part" key={x.t}><h3>{x.t}</h3>{x.p}</div>)}</div>
    </div></div>
  );
}
