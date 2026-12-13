import { Img } from './Img';

/** Who uses the app on this phone. There are no accounts: each phone is a guest of the workspace (see App.tsx). */
export interface Shopper { id: string; name: string; email: string }

/**
 * This phone's guest: a random id kept on the phone, which marks the products it saves. The workspace's visitor behind it may
 * change when its token ends; this id stays, so the saved products stay.
 */
export function guest(): Shopper {
  const KEPT = 'shopping-lab.guest';
  let id = localStorage.getItem(KEPT);
  if (!id) { id = `guest-${crypto.randomUUID()}`; localStorage.setItem(KEPT, id); }
  return { id: '', name: '', email: id };
}

// The start page's wall: the app's own photos (credits in public/img/credits.json).
const COLS = [['life-sneakers', 'hp-white', 'life-shopping'], ['hp-graphite', 'life-portrait', 'watch'], ['life-headphones', 'jacket', 'sneakers']];

/** The start page: "Get started" opens the app as this phone's guest, with no account. */
export function Welcome({ onIn }: { onIn: () => void }) {
  return (
    <div className="app wel">
      <div className="mosaic">
        <div className="tilt">
          {COLS.map((c, i) => (
            <div key={i} className="col" style={{ marginTop: [70, 0, 110][i] }}>
              {c.map((n) => <Img key={n} src={`/img/${n}.webp`} w="100%" h={n === 'life-portrait' ? 250 : 170} cover />)}
            </div>
          ))}
        </div>
        <div className="fade" />
      </div>
      <div className="wtext">
        <h2 className="center" style={{ fontSize: 31, lineHeight: 1.12, margin: 0 }}>Buy the right one,<br />at the right price</h2>
        <>
          <p className="muted center" style={{ margin: '12px 18px 0' }}>Nine AI agents compare the stores, read the reviews and score every product for you.</p>
          <button className="btn" style={{ margin: '26px auto 0', maxWidth: 280, padding: 16, borderRadius: 14 }} onClick={onIn}>Get started</button>
        </>
      </div>
    </div>
  );
}
