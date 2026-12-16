import { TrendBoard } from './board/TrendBoard';
import { ComparisonBoard } from './board/ComparisonBoard';
import { AnomalyBoard } from './board/AnomalyBoard';
import type { BoardData } from './board/types';
import './board/board.css';

/**
 * Agentivity custom widget: the agent team's output must validate against this
 * component's JSON Schema counterpart (see board/types.ts) and picks `layout`
 * itself — there is no fixed pipeline, the Planner chooses the board shape.
 */
export function DynamicBoard(props: BoardData) {
  switch (props.layout) {
    case 'comparison':
      return <ComparisonBoard data={props} />;
    case 'anomaly':
      return <AnomalyBoard data={props} />;
    case 'trend':
    default:
      return <TrendBoard data={props} />;
  }
}
