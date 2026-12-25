// Demo mode (?demo in the address, or VITE_DEMO=1): the app runs on made-up data, with no workspace and no sign-in.
// Stores, brands, products and prices are made up; the photos are the app's own (credits in public/img/credits.json).
// Each score is the sum of its axes times the search's weights_pct, rounded, as the product screen shows it: change one, change the other.
import type { Row } from './agentivity';
import type { Talk } from './searches';

export const DEMO = new URLSearchParams(location.search).has('demo') || import.meta.env.VITE_DEMO === '1';
export const DEMO_SHOPPER = { id: 'demo', name: 'Maya Reyes', email: 'maya@example.com' };

const at = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();
const row = (id: number, data: Record<string, unknown>, daysAgo = 1): Row => ({ id, createdAt: at(daysAgo), updatedAt: at(daysAgo), ...data });
const shop = (name: string) => `https://example.com/${name.toLowerCase().replace(/\s+/g, '-')}`;

const SEARCHES: Row[] = [
  row(1, { status: 'scored', product: 'Noise-cancelling headphones', category: 'Headphones', budget_min: 100, budget_max: 250, currency: 'USD',
    must_haves: ['Noise cancelling', '30 h+ battery', 'Over-ear'], nice_to_haves: ['Two devices at once'], median_price: 219,
    weights_pct: { match: 34, value: 26, reputation: 21, confidence: 9, savings: 10 } }, 2),
  row(2, { status: 'scored', product: 'Light jacket for spring', category: 'Clothes', budget_max: 180, currency: 'USD',
    must_haves: ['Water resistant', 'Packable'], weights_pct: { match: 40, value: 25, reputation: 20, confidence: 8, savings: 7 } }, 7),
  row(3, { status: 'planned', product: 'White running shoes', category: 'Shoes', budget_max: 140, currency: 'USD', must_haves: ['Size 9', 'Cushioned'] }, 0),
];

const offer = (store: string, price: number, was?: number) => ({ [store.toLowerCase()]: { price, was_price: was ?? null, url: shop(store), in_stock: true } });
const PRODUCTS: Row[] = [
  row(11, { search_id: '1', name: 'Aurel Quiet 700', brand: 'Aurel', best_store: 'brightcart', best_url: shop('Brightcart'), best_image_url: '/img/hp-graphite.webp',
    best_price: 219, best_was_price: 279, rating: 4.6, review_count: 3412, in_stock: true, must_have_met: 'yes', must_have_notes: 'Meets your 3 must-haves. Brightcart lists it at $219, down from $279.',
    offers: { ...offer('Brightcart', 219, 279), ...offer('Marlow', 234) }, score: 91, rank: 1, badges: ['Best value'],
    axes: { match: 100, value: 92, reputation: 88, confidence: 100, savings: 54 },
    review_signals: { recurring_praise: ['Noise cancelling is strong on flights', 'Comfortable for hours'], recurring_complaints: ['The case is bulky'], warnings: [], trust: 'good' },
    specs_normalized: { battery: '32 h', weight: '254 g', noise_cancelling: 'Adaptive', two_devices: 'Yes', warranty: '2 years' } }),
  row(12, { search_id: '1', name: 'Sonra Air Max', brand: 'Sonra', best_store: 'marlow', best_url: shop('Marlow'), best_image_url: '/img/hp-white.webp',
    best_price: 249, rating: 4.7, review_count: 1906, in_stock: true, must_have_met: 'yes', must_have_notes: 'Meets your 3 must-haves.',
    offers: offer('Marlow', 249), score: 83, rank: 2, badges: ['Best reviews'], axes: { match: 100, value: 80, reputation: 92, confidence: 100, savings: 0 },
    review_signals: { recurring_praise: ['Very light', 'Clear calls'], recurring_complaints: ['Touch controls are sensitive'] },
    specs_normalized: { battery: '30 h', weight: '250 g', noise_cancelling: 'Adaptive', two_devices: 'Yes', warranty: '2 years' } }),
  row(13, { search_id: '1', name: 'Kova Studio NC', brand: 'Kova', best_store: 'marlow', best_url: shop('Marlow'), best_image_url: '/img/hp-sand.webp',
    best_price: 179, best_was_price: 199, rating: 4.3, review_count: 5120, in_stock: true, must_have_met: 'yes', must_have_notes: 'Meets your 3 must-haves; the cheapest.',
    offers: { ...offer('Marlow', 179, 199), ...offer('Brightcart', 185) }, score: 78, rank: 3, badges: ['Lowest price'], axes: { match: 75, value: 100, reputation: 70, confidence: 100, savings: 25 },
    review_signals: { recurring_praise: ['Long battery'], recurring_complaints: ['Heavier than most'] },
    specs_normalized: { battery: '40 h', weight: '290 g', noise_cancelling: 'Standard', two_devices: 'No', warranty: '1 year' } }),
  row(14, { search_id: '1', name: 'Pell On-Ear 2', brand: 'Pell', best_store: 'marlow', best_url: shop('Marlow'), best_image_url: '/img/hp-black.webp',
    best_price: 129, rating: 4.1, review_count: 880, in_stock: true, must_have_met: 'no', must_have_notes: 'On-ear, not over-ear.',
    offers: offer('Marlow', 129), score: 61, rank: 4, badges: ['Partial match'], axes: { match: 40, value: 100, reputation: 62, confidence: 98, savings: 0 },
    specs_normalized: { battery: '35 h', weight: '180 g', noise_cancelling: 'Standard', two_devices: 'Yes', warranty: '1 year' } }),
  row(15, { search_id: '1', name: 'Vanta Pro X', brand: 'Vanta', best_image_url: '/img/hp-graphite.webp', best_price: 329, excluded_reason: 'not among the closest matches' }),
  row(21, { search_id: '2', name: 'Fjell Light Down', brand: 'Fjell', best_store: 'brightcart', best_url: shop('Brightcart'), best_image_url: '/img/jacket.webp',
    best_price: 149, best_was_price: 189, rating: 4.5, review_count: 1240, in_stock: true, must_have_met: 'yes', must_have_notes: 'Water resistant and packs into its pocket.',
    offers: offer('Brightcart', 149, 189), score: 90, rank: 1, badges: ['Best value'], axes: { match: 100, value: 85, reputation: 86, confidence: 100, savings: 52 },
    review_signals: { recurring_praise: ['Warm for its weight'], recurring_complaints: ['Runs a little small'] }, specs_normalized: { weight: '310 g', fill: 'Down 80/20', packable: 'Yes' } }),
  row(22, { search_id: '2', name: 'Tarn Shell Light', brand: 'Tarn', best_store: 'marlow', best_url: shop('Marlow'), best_image_url: '/img/jacket.webp',
    best_price: 129, rating: 4.2, review_count: 410, in_stock: true, must_have_met: 'yes', score: 80, rank: 2, badges: ['Lowest price'],
    axes: { match: 90, value: 92, reputation: 68, confidence: 87, savings: 0 }, specs_normalized: { weight: '280 g', fill: 'Synthetic', packable: 'Yes' } }),
];

const COMPARISON: Row[] = [
  row(31, { search_id: '1', attribute: 'Noise cancelling', better: 'higher', best_product_id: '11', values: { 11: 'Adaptive', 12: 'Adaptive', 13: 'Standard', 14: 'Standard' } }),
  row(32, { search_id: '1', attribute: 'Battery', unit: 'h', better: 'higher', best_product_id: '13', values: { 11: '32', 12: '30', 13: '40', 14: '35' } }),
  row(33, { search_id: '1', attribute: 'Weight', unit: 'g', better: 'lower', best_product_id: '12', values: { 11: '254', 12: '250', 13: '290', 14: '180' } }),
  row(34, { search_id: '1', attribute: 'Two devices', better: 'yes', best_product_id: '11', values: { 11: 'Yes', 12: 'Yes', 13: 'No', 14: 'Yes' } }),
  row(35, { search_id: '1', attribute: 'Warranty', unit: 'years', better: 'higher', best_product_id: '11', values: { 11: '2', 12: '2', 13: '1', 14: '1' } }),
];

const REPORTS: Row[] = [
  row(41, { search_id: '1', store: 'marlow', status: 'ok', candidate_count: 24 }),
  row(42, { search_id: '1', store: 'brightcart', status: 'ok', candidate_count: 19 }),
  row(43, { search_id: '2', store: 'marlow', status: 'ok', candidate_count: 18 }),
  row(44, { search_id: '2', store: 'brightcart', status: 'ok', candidate_count: 18 }),
];

let saved: Row[] = [
  row(51, { user: DEMO_SHOPPER.email, product_id: 11, search_id: '1', name: 'Aurel Quiet 700', image_url: '/img/hp-graphite.webp', best_price: 219, currency: 'USD', best_store: 'Brightcart', score: 91, category: 'Headphones' }),
  row(52, { user: DEMO_SHOPPER.email, product_id: 12, search_id: '1', name: 'Sonra Air Max', image_url: '/img/hp-white.webp', best_price: 249, currency: 'USD', best_store: 'Marlow', score: 83, category: 'Headphones' }),
  row(53, { user: DEMO_SHOPPER.email, product_id: 21, search_id: '2', name: 'Fjell Light Down', image_url: '/img/jacket.webp', best_price: 149, currency: 'USD', best_store: 'Brightcart', score: 90, category: 'Clothes' }),
];

export const demoTables = {
  searchRow: (id: string) => SEARCHES.find((s) => String(s.id) === id),
  rows: (table: 'products' | 'comparison' | 'reports', searchId: string) =>
    ({ products: PRODUCTS, comparison: COMPARISON, reports: REPORTS }[table]).filter((r) => r.search_id === searchId),
  saved: () => saved,
  save: (data: Record<string, unknown>) => { const r = row(Math.max(0, ...saved.map((s) => s.id)) + 1, data, 0); saved = [r, ...saved]; return r; },
  unsave: (id: number) => { saved = saved.filter((s) => s.id !== id); },
};

const talk = (t: Partial<Talk>) => ({ channels: [], questions: [], ...t }) as unknown as Talk;
export const DEMO_TALKS: Talk[] = [
  talk({ executionId: 'demo-3', state: 'active', createdAt: at(0), asked: 'White running shoes, size 9, under $140', searchId: '3' }),
  talk({ executionId: 'demo-1', state: 'completed', createdAt: at(2), asked: 'Noise-cancelling headphones under $250', searchId: '1' }),
  talk({ executionId: 'demo-2', state: 'completed', createdAt: at(7), asked: 'A light jacket for spring', searchId: '2' }),
];
