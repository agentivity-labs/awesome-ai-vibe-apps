/** The team names its icons ("trending-up", "alert-triangle"…); the board shows them as emoji. An emoji is kept as it is. */
const NAMED: [RegExp, string][] = [
  [/trend.*down|decline|fall|drop|minus/, '📉'],
  [/trend|growth|up|rise|chart|line/, '📈'],
  [/alert|warn|triangle|danger|anomal|spike/, '⚠️'],
  [/award|trophy|star|best|medal/, '🏆'],
  [/percent|ratio|rate/, '％'],
  [/euro|dollar|money|revenue|mrr|coin|wallet|credit|cash/, '💶'],
  [/user|customer|people|account/, '👥'],
  [/ticket|support|inbox|message|help/, '🎫'],
  [/clock|time|calendar|date/, '🗓️'],
  [/shield|sla|lock/, '🛡️'],
  [/target|goal|aim/, '🎯'],
  [/mega|campaign|marketing|ad/, '📣'],
  [/globe|map|region|world/, '🌍'],
  [/bulb|idea|insight|info/, '💡'],
  [/check|ok|good|success/, '✅'],
  [/x|stop|bad|error|fail/, '⛔'],
];

export function iconOf(name: string | undefined, fallback = '📊'): string {
  if (!name) return fallback;
  if (!/^[a-z0-9 _-]+$/i.test(name)) return name; // already an emoji or a symbol
  const key = name.toLowerCase();
  return NAMED.find(([re]) => re.test(key))?.[1] ?? fallback;
}
