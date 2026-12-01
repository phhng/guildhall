import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { ErrorToast, Field, GoldButton, Heading, Panel, Screen, Txt } from '@/components/ui';
import { api } from '@/services';
import { errorMessage } from '@/services/errors';
import { INVITABLE_ROLES, type Member, type Role } from '@/services/schemas';
import { ROLE_LABEL, can } from '@/services/permissions';
import { useAuth } from '@/store/authStore';
import { useRole, useWorkspace } from '@/store/workspaceStore';
import { useTheme } from '@/theme/useTheme';
import type { InviteReceipt } from '@/services/types';

export default function Members() {
  const router = useRouter();
  const { c, radius } = useTheme();
  const guildhallId = useWorkspace((state) => state.guildhallId);
  const role = useRole();
  const userId = useAuth((state) => state.user?.id);
  const [members, setMembers] = useState<Member[]>([]);
  const [invite, setInvite] = useState<InviteReceipt | null>(null);
  const [inviteRole, setInviteRole] = useState<Exclude<Role, 'guildmaster'>>('squire');
  const [maxUses, setMaxUses] = useState('1');
  const [expiresInHours, setExpiresInHours] = useState('168');
  const [pendingRemovalId, setPendingRemovalId] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(guildhallId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!guildhallId) return;
    let active = true;
    api.members.list(guildhallId).then((result) => {
      if (active) {
        setMembers(result);
        setError(null);
      }
    }).catch((e: unknown) => {
      if (active) setError(errorMessage(e));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [guildhallId]);

  const createInvite = async () => {
    if (!guildhallId) return;
    setSaving(true);
    setError(null);
    try {
      setInvite(await api.invites.create({
        guildhallId, role: inviteRole,
        maxUses: Number(maxUses), expiresInHours: Number(expiresInHours),
      }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const updateRole = async (member: Member, nextRole: Exclude<Role, 'guildmaster'>) => {
    if (!guildhallId) return;
    setSaving(true);
    setLoading(true);
    setError(null);
    try {
      await api.members.setRole({ guildhallId, userId: member.userId, role: nextRole });
      setMembers(await api.members.list(guildhallId));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
      setSaving(false);
    }
  };

  const removeMember = async (member: Member) => {
    if (!guildhallId) return;
    setSaving(true);
    setError(null);
    try {
      await api.members.remove({ guildhallId, userId: member.userId });
      setPendingRemovalId(null);
      setMembers(await api.members.list(guildhallId));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
      setSaving(false);
    }
  };

  return (
    <Screen loading={loading}>
      <Heading>Guildhall members</Heading>
      <ErrorToast message={error} />
      {!guildhallId ? (
        <Panel><Txt muted>Choose a guildhall before managing its members.</Txt></Panel>
      ) : (
        <>
          {can(role, 'audit.read') && <GoldButton variant="ghost" label="Audit log" onPress={() => router.push('/audit-log')} />}
          {loading && <Txt muted>Loading members...</Txt>}
          {!loading && members.map((member) => (
            <Panel key={member.userId}>
              <Txt bold>{member.avatar ? `${member.avatar} ` : ''}{member.displayName}</Txt>
              <Txt muted>{member.characterClass ?? 'Unclassed'} · {ROLE_LABEL[member.role]}</Txt>
              {can(role, 'member.role') && member.role !== 'guildmaster' && member.userId !== userId && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {INVITABLE_ROLES.filter((nextRole) => nextRole !== member.role).map((nextRole) => (
                    <GoldButton key={nextRole} variant="ghost" label={`Set ${member.displayName} to ${ROLE_LABEL[nextRole]}`}
                      disabled={saving} onPress={() => updateRole(member, nextRole)} />
                  ))}
                </View>
              )}
              {can(role, 'member.remove') && member.role !== 'guildmaster' && member.userId !== userId && (
                pendingRemovalId === member.userId ? (
                  <View style={{ gap: 8 }}>
                    <Txt accessibilityRole="alert">Remove {member.displayName} from this guildhall?</Txt>
                    <GoldButton label={`Confirm removal of ${member.displayName}`} disabled={saving} onPress={() => removeMember(member)} />
                    <GoldButton variant="ghost" label="Cancel removal" onPress={() => setPendingRemovalId(null)} />
                  </View>
                ) : (
                  <GoldButton variant="ghost" label={`Remove ${member.displayName}`} onPress={() => setPendingRemovalId(member.userId)} />
                )
              )}
            </Panel>
          ))}

          {can(role, 'invite.create') && (
            <Panel>
              <Heading size={22}>Create an invitation</Heading>
              <Txt muted>Codes are shown once. Only a hash is retained by this in-memory service.</Txt>
              <Txt muted>Invite role</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {INVITABLE_ROLES.map((item) => (
                  <Pressable key={item} accessibilityRole="radio" accessibilityLabel={`Invite as ${ROLE_LABEL[item]}`}
                    accessibilityState={{ selected: inviteRole === item }} onPress={() => setInviteRole(item)}
                    style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: inviteRole === item ? c.gold : c.leatherEdge, borderRadius: radius }}>
                    <Txt>{ROLE_LABEL[item]}</Txt>
                  </Pressable>
                ))}
              </View>
              <Field label="Maximum uses (1-100)" value={maxUses} onChangeText={setMaxUses} keyboardType="number-pad" />
              <Field label="Expires in hours (1-720)" value={expiresInHours} onChangeText={setExpiresInHours} keyboardType="number-pad" />
              <GoldButton label="Create invite code" loading={saving} onPress={createInvite} />
              {invite && (
                <Panel>
                  <Txt bold>Invitation code</Txt>
                  <Txt selectable accessibilityLabel="Invitation code value">{invite.code}</Txt>
                  <Txt muted>Role: {ROLE_LABEL[invite.role]} · Uses: {invite.maxUses} · Expires: {new Date(invite.expiresAt).toLocaleString()}</Txt>
                </Panel>
              )}
            </Panel>
          )}
        </>
      )}
    </Screen>
  );
}
