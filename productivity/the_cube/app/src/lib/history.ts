import type { BoardData } from '../widgets/board/types';

/** The small curve of a board, for its card in the Library. */
export function sparklineFor(board: BoardData): number[] | undefined {
  if (board.layout === 'trend') return board.lineChart?.data;
  if (board.layout === 'anomaly') return board.chart?.data;
  if (board.layout === 'comparison') return board.bars?.items.map((i) => i.value);
  return undefined;
}

export function timeAgo(ts: number): string {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (!Number.isFinite(mins)) return '';
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1 day ago';
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? '1 wk ago' : `${weeks} wks ago`;
}
