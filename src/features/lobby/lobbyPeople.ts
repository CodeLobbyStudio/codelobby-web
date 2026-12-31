import type { Lobby } from './lobbyApi';

export type Person = { name: string; detail?: string };

/** Who each member is, for the host: the name and the student number (or e-mail name). */
export function peopleOf(lobby: Lobby) {
  const people = new Map<number, Person>();
  for (const member of lobby.members) {
    if (member.displayName)
      people.set(member.userId, { name: member.displayName });
  }
  for (const progress of lobby.participantProgress ?? []) {
    people.set(progress.userId, {
      name: people.get(progress.userId)?.name ?? progress.emailId,
      detail: progress.studentNumber
        ? `Nr indeksu ${progress.studentNumber}`
        : progress.emailId,
    });
  }
  return people;
}
