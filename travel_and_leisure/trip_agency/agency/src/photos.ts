// A photo for a destination, from the licensed photos of the app (credits in public/img/credits.json).
const PHOTOS: [RegExp, string][] = [
  [/lisbon|lisboa|alfama|sintra/i, 'lisbon'], [/porto|douro|gaia/i, 'porto'], [/kyoto|japan|osaka|tokyo/i, 'kyoto'],
  [/iceland|reykjav/i, 'iceland'], [/santorini|oia|greece|crete/i, 'santorini'], [/capri|naples/i, 'capri'],
  [/amalfi|positano|sorrento/i, 'amalfi'], [/paris|france/i, 'paris'], [/seville|sevilla|spain|andalus/i, 'seville'],
  [/marrakech|morocco/i, 'marrakech2'], [/bali|indonesia/i, 'bali'], [/new york|nyc/i, 'newyork'],
  [/amsterdam|netherlands/i, 'amsterdam'], [/dubrovnik|croatia/i, 'dubrovnik'], [/alps|switzerland|chamonix|ski/i, 'alps'],
];

export const photoFor = (destination: string) => `/img/${PHOTOS.find(([re]) => re.test(destination))?.[1] ?? 'plane'}.jpg`;
