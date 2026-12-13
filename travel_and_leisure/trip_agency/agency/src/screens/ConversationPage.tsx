import { ArrowLeft, ArrowRight, MessageSquare } from 'lucide-react';
import { TABLES, fullName, text, type Row } from '../agentivity';
import { AdviserChat } from '../AdviserChat';
import { tripOf, useConversations } from '../conversations';
import { useRows } from '../useRows';
import type { Adviser } from '../SignIn';

/** One conversation with the team, full page: a trip being planned before the team has filed it, or any conversation opened. */
export default function ConversationPage({ executionId, client, me, back, openTrip }: {
  executionId: string; client?: Row; me: Adviser; back: () => void; openTrip: (t: Row) => void;
}) {
  const trips = useRows(TABLES.trips);
  const { convs } = useConversations();
  const cv = convs?.find((x) => x.executionId === executionId);
  const filed = cv && tripOf(trips.rows, { ...cv, clientId: cv.clientId ?? (client && text(client.clientId)) });
  return (
    <div className="page">
      <div className="head">
        <div>
          <button className="ghost back2" onClick={back}><ArrowLeft size={15} />Back</button>
          <h1>{client ? `${fullName(client)}'s trip` : 'Conversation'}</h1>
          <p className="sub">{filed ? 'The team has filed the trip.' : 'The team files the trip as soon as it knows where and when.'}</p>
        </div>
        {filed && <button className="dark" onClick={() => openTrip(filed)}>Trip file<ArrowRight size={14} /></button>}
      </div>
      <section className="block chatbox wide">
        <h3><MessageSquare size={14} />With the team</h3>
        <AdviserChat executionId={executionId} client={client} me={me} />
      </section>
    </div>
  );
}
