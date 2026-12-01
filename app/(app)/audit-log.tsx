import { useEffect, useState } from 'react';
import { ErrorToast, Heading, Panel, Screen, Txt } from '@/components/ui';
import { api } from '@/services';
import { errorMessage } from '@/services/errors';
import type { AuditEntry } from '@/services/schemas';
import { useWorkspace } from '@/store/workspaceStore';

export default function AuditLog() {
  const guildhallId = useWorkspace((state) => state.guildhallId);
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(Boolean(guildhallId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!guildhallId) return;
    let active = true;
    api.audit.list(guildhallId).then((result) => {
      if (active) {
        setEntries(result);
        setError(null);
      }
    }).catch((e: unknown) => {
      if (active) setError(errorMessage(e));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [guildhallId]);

  return (
    <Screen loading={loading}>
      <Heading>Guildhall audit log</Heading>
      <Txt muted>Recent guildhall actions, including permission denials. Visible to Officers and Guildmasters.</Txt>
      <ErrorToast message={error} />
      {!guildhallId && <Panel><Txt muted>Choose a guildhall to view its audit log.</Txt></Panel>}
      {loading && <Txt muted>Loading audit entries...</Txt>}
      {!loading && !error && entries.length === 0 && <Panel><Txt muted>No recorded actions yet.</Txt></Panel>}
      {entries.map((entry) => (
        <Panel key={entry.id}>
          <Txt bold>{entry.ok ? 'Allowed' : 'Denied'} · {entry.action}</Txt>
          <Txt>{entry.detail ?? entry.target}</Txt>
          <Txt muted>{new Date(entry.at).toLocaleString()} · Actor {entry.actorId}</Txt>
        </Panel>
      ))}
    </Screen>
  );
}
