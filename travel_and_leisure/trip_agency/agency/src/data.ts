// Example data for the advisers' app, until it reads the team's data through the Agentivity SDK.
// Names, prices and booking references are examples.

export type AgentKey =
  | 'trip-manager' | 'flights' | 'hotels' | 'cars' | 'transfers' | 'dining' | 'insurance'
  | 'activities' | 'documents' | 'budget' | 'payment' | 'reservations' | 'on-trip';

export interface Agent {
  key: AgentKey;
  name: string;
  job: string;
  icon: string;
  now?: string;
}

/** The 13 agents of the Template "Trip Manager Team". */
export const AGENTS: Agent[] = [
  { key: 'trip-manager', name: 'Trip Manager', job: 'Leads each trip, talks with the adviser and hands work to the specialists', icon: 'Compass', now: 'Working on 5 trips' },
  { key: 'flights', name: 'Flight Specialist', job: 'Finds and proposes flights', icon: 'Plane', now: 'Lisbon, after 9 am' },
  { key: 'hotels', name: 'Hotel Specialist', job: 'Finds stays that fit the client', icon: 'BedDouble', now: 'Porto weekend' },
  { key: 'cars', name: 'Car Rental Specialist', job: 'Proposes rental cars', icon: 'Car', now: 'Waiting for an adviser' },
  { key: 'transfers', name: 'Ground Transport', job: 'Airport transfers and passes', icon: 'Bus' },
  { key: 'dining', name: 'Restaurants & Dining', job: 'Tables that fit tastes and diets', icon: 'Utensils', now: 'Lisbon, no seafood' },
  { key: 'insurance', name: 'Travel Insurance', job: 'Cover levels to choose from', icon: 'ShieldCheck' },
  { key: 'activities', name: 'Activity Planner', job: 'The trip, day by day', icon: 'MapPin', now: 'Amalfi, days 3 to 6' },
  { key: 'documents', name: 'Visas & Documents', job: 'Entry rules and passports', icon: 'FileCheck' },
  { key: 'budget', name: 'Currency & Budget', job: 'Keeps the total in the budget', icon: 'Wallet' },
  { key: 'payment', name: 'Payment Agent', job: 'The payment step', icon: 'CreditCard', now: '1 payment refused' },
  { key: 'reservations', name: 'Reservation Agent', job: 'Books everything once paid', icon: 'Ticket', now: '3 booked today' },
  { key: 'on-trip', name: 'On-Trip Assistant', job: 'Helps clients on the road', icon: 'LifeBuoy', now: '23 travellers' },
];

export interface Client {
  /** firstname + 6 random digits, made once: the id that names the client in the tables and in each conversation. */
  id: string;
  name: string;
  initials: string;
  from: string;
  photo: string;
  tags: string[];
  next: string;
}

export const CLIENTS: Client[] = [
  { id: 'lea482913', name: 'Léa & Hugo Martin', initials: 'LM', from: 'Lyon · client since 2023 · 3 trips', photo: 'lisbon2', tags: ['food', 'views', 'no early flights'], next: 'Lisbon · 15 March' },
  { id: 'ada730154', name: 'The Okafor family', initials: 'AO', from: 'Manchester · 2 adults, 2 children', photo: 'kyoto2', tags: ['family', 'culture', 'quiet hotels'], next: 'Kyoto · 2 April' },
  { id: 'marc215867', name: 'Marc Petit', initials: 'MP', from: 'Nantes · honeymoon', photo: 'santorini', tags: ['romantic', 'sea view', 'surprises'], next: 'Santorini · 20 May' },
  { id: 'nina904321', name: 'Nina Weber', initials: 'NW', from: 'Munich · travels alone', photo: 'iceland', tags: ['road trips', 'nature', 'photography'], next: 'Iceland · 8 June' },
  { id: 'tom318640', name: 'Tom Becker', initials: 'TB', from: 'Berlin · 6 trips', photo: 'porto', tags: ['weekends', 'wine', 'walking'], next: 'Porto · 23 January' },
  { id: 'anna557208', name: 'Anna Novak', initials: 'AN', from: 'Prague · on the road now', photo: 'belem', tags: ['museums', 'history'], next: 'In Lisbon today' },
  { id: 'giulia126495', name: 'Giulia Rossi', initials: 'GR', from: 'Milan · family of 4', photo: 'beach', tags: ['beach', 'kids club'], next: 'In Porto today' },
  { id: 'claire849372', name: 'Claire Moreau', initials: 'CM', from: 'Paris · 2 trips', photo: 'capri', tags: ['islands', 'boats'], next: 'Santorini · Sunday' },
];

export type Stage = 'new' | 'planning' | 'client' | 'booked' | 'road';
export const STAGES: { key: Stage; name: string }[] = [
  { key: 'new', name: 'New request' },
  { key: 'planning', name: 'Team planning' },
  { key: 'client', name: 'Waiting for client' },
  { key: 'booked', name: 'Booked' },
  { key: 'road', name: 'On the road' },
];

export interface Trip {
  id: string;
  place: string;
  detail: string;
  photo: string;
  stage: Stage;
  progress: number;
  clients: string[];
}

export const TRIPS: Trip[] = [
  { id: 't1', place: 'Seville', detail: 'Long weekend · 2 · €1,100', photo: 'seville', stage: 'new', progress: 5, clients: ['TB'] },
  { id: 't2', place: 'Dubrovnik', detail: '5 days · 2 · €1,800', photo: 'dubrovnik', stage: 'new', progress: 5, clients: ['CM'] },
  { id: 't3', place: 'Zermatt', detail: 'Ski week · 4 · €4,200', photo: 'alps', stage: 'new', progress: 5, clients: ['LG'] },
  { id: 't4', place: 'Capri', detail: '4 days · 2 · €2,400', photo: 'capri', stage: 'planning', progress: 20, clients: ['MP'] },
  { id: 't5', place: 'Amalfi coast', detail: 'Group of 8 · €9,600', photo: 'amalfi', stage: 'planning', progress: 45, clients: ['TB', 'NW'] },
  { id: 't6', place: 'Bali', detail: '12 days · 2 · €3,900', photo: 'bali', stage: 'planning', progress: 30, clients: ['AN'] },
  { id: 't7', place: 'New York', detail: '6 days · 4 · €6,900', photo: 'newyork', stage: 'client', progress: 80, clients: ['LG'] },
  { id: 't8', place: 'Lisbon', detail: '15–19 Mar · 2 · €1,400', photo: 'lisbon', stage: 'client', progress: 70, clients: ['LM', 'HM'] },
  { id: 't9', place: 'Iceland', detail: 'Road trip · 1 · €2,600', photo: 'iceland', stage: 'client', progress: 60, clients: ['NW'] },
  { id: 't10', place: 'Paris', detail: 'Weekend · 2 · €980', photo: 'paris', stage: 'booked', progress: 100, clients: ['CM'] },
  { id: 't11', place: 'Kyoto', detail: '10 days · 4 · €7,800', photo: 'kyoto', stage: 'booked', progress: 100, clients: ['AO'] },
  { id: 't12', place: 'Santorini', detail: 'Honeymoon · 2 · €3,100', photo: 'santorini', stage: 'booked', progress: 100, clients: ['MP'] },
  { id: 't13', place: 'Amsterdam', detail: 'Paul Durand · last day', photo: 'amsterdam', stage: 'road', progress: 100, clients: ['PD'] },
  { id: 't14', place: 'Porto', detail: 'Rossi family · day 2 of 5', photo: 'porto', stage: 'road', progress: 100, clients: ['GR'] },
  { id: 't15', place: 'Lisbon', detail: 'Anna Novak · day 3 of 4', photo: 'belem', stage: 'road', progress: 100, clients: ['AN'] },
];

export type Need = 'approve' | 'call' | 'answer' | 'team';
export interface Request {
  id: string;
  client: string;
  time: string;
  photo: string;
  text: string;
  need: Need;
  action: string;
}

export const REQUESTS: Request[] = [
  { id: 'martin', client: 'Léa & Hugo Martin', time: '09:12', photo: 'lisbon', text: 'Lisbon, 15–19 March. Two flight options to approve.', need: 'approve', action: 'Approve flights' },
  { id: 'ada730154', client: 'The Okafor family', time: '08:47', photo: 'kyoto', text: 'Kyoto, 10 days. The bank refused the payment.', need: 'call', action: 'Call the client' },
  { id: 'marc215867', client: 'Marc Petit', time: '08:30', photo: 'santorini', text: 'Santorini honeymoon. Can the sunset dinner be a surprise?', need: 'answer', action: 'Answer' },
  { id: 'nina904321', client: 'Nina Weber', time: 'Yesterday', photo: 'iceland', text: 'Iceland road trip. A 4×4 puts her €240 over budget.', need: 'approve', action: 'Approve car' },
  { id: 'group', client: 'Group of 8', time: 'Yesterday', photo: 'amalfi', text: 'Amalfi coast. Days 3 to 6 being planned.', need: 'team', action: 'Team working' },
];

export interface Message {
  from: 'client' | AgentKey;
  text?: string;
  hotels?: { name: string; note: string; price: number; photo: string; recommended?: boolean }[];
}

export const CONVERSATION: Message[] = [
  { from: 'client', text: 'Hi! A long weekend in Lisbon for the two of us in March, around €1,400. Nice views, good food, nothing too early in the morning please.' },
  { from: 'trip-manager', text: 'Lovely. 15 to 19 March from Lyon, for two. The hotel team found three small places with a view. Which one feels right?' },
  {
    from: 'hotels',
    hotels: [
      { name: 'Guesthouse, Alfama', note: 'Terrace over the river', price: 128, photo: 'lisbon', recommended: true },
      { name: 'Design hotel, Chiado', note: 'Near the restaurants', price: 152, photo: 'bedroom' },
      { name: 'Apartment, Príncipe Real', note: 'Quiet, with a kitchen', price: 115, photo: 'lisbon2' },
    ],
  },
  { from: 'client', text: 'The guesthouse in Alfama!' },
];

export const TRIP_STEPS = [
  { icon: 'BedDouble', name: 'Guesthouse, Alfama', note: '4 nights · €512', state: 'done' },
  { icon: 'Plane', name: 'Flights', note: '2 options to approve', state: 'approve' },
  { icon: 'Car', name: 'Airport transfer', note: '', state: 'next' },
  { icon: 'Utensils', name: 'Dinners', note: 'No seafood for Hugo', state: 'working' },
  { icon: 'FileCheck', name: 'Documents', note: 'EU ID cards are enough', state: 'done' },
] as const;

export const INCIDENT = {
  title: 'The Rossi family, Porto',
  sub: 'Day 1 of 5 · 4 travellers',
  alert: 'Flight 3 h late',
  photo: 'porto',
  steps: [
    { who: 'on-trip' as AgentKey, what: 'On-Trip Assistant saw the delay', note: 'Arrival moved from 11:40 to 14:45', time: '06:58' },
    { who: 'transfers' as AgentKey, what: 'Airport transfer moved to 15:00', note: 'Same driver, no extra cost', time: '07:04' },
    { who: 'dining' as AgentKey, what: 'Lunch replaced by a late dinner', note: "Table for 4 at 20:30, kids' menu", time: '07:09' },
    { who: 'activities' as AgentKey, what: 'Ribeira walk moved to tomorrow morning', note: 'Day 2 rebuilt around it', time: '07:12' },
    { who: 'trip-manager' as AgentKey, what: 'Sent the new day to Giulia', note: 'Before and after, to approve', time: '07:15' },
    { who: 'GR', what: 'Giulia approved the new day', note: 'From the phone app', time: '07:42' },
  ],
};

export const ABROAD = [
  { name: 'Anna Novak · Lisbon', note: 'Museum closed · swapped with Belém, approved', photo: 'belem', state: 'Solved' },
  { name: 'Léo Garnier · Kyoto', note: 'Day 4 of 10 · all good', photo: 'kyoto2', state: 'On plan' },
  { name: 'The Moreau family · New York', note: 'Day 2 of 6 · all good', photo: 'newyork', state: 'On plan' },
  { name: 'Sami & Inès · Marrakech', note: 'Asked for a hammam tomorrow', photo: 'marrakech2', state: 'Team on it' },
  { name: 'Laura Bianchi · Dubrovnik', note: 'Day 1 of 5 · boat trip tomorrow', photo: 'dubrovnik', state: 'On plan' },
  { name: 'Yuki & Ken · Bali', note: 'Day 7 of 12 · cooking class booked', photo: 'bali', state: 'On plan' },
  { name: 'Paul Durand · Amsterdam', note: 'Flies home tonight · transfer at 18:00', photo: 'amsterdam', state: 'On plan' },
];

export const img = (name: string) => `/img/${name}.jpg`;
export const avatar = (key: AgentKey) => `/img/avatars/${key}.webp`;
