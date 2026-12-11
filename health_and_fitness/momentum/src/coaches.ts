import type { AgUiChatMember, AgUiMemberAvatar } from '@agentivity-labs/sdk-react';

/** The portrait of each coach, by the name the Template gives it: the ids change with each workspace that imports it, the names do not. */
const PORTRAITS: Record<string, string> = {
  'Head Coach': 'head',
  'Training Coach': 'training',
  'Load Coach': 'load',
  'Nutrition Coach': 'nutrition',
  'Safety Coach': 'safety',
};

/** The coach's portrait, for the team header and the chat; a member without one keeps the icon its team gave it. */
export function coachPortrait(member: AgUiChatMember): AgUiMemberAvatar | undefined {
  const file = member.displayName ? PORTRAITS[member.displayName.trim()] : undefined;
  return file ? { imageUrl: `${import.meta.env.BASE_URL}coaches/${file}.webp` } : undefined;
}
