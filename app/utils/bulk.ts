import type { Episode } from "./queries.ts";

/** What someone wants to change in an episode, but did not save yet */
export interface Draft {
  statuses: Record<string, boolean>;
  finished?: boolean;
  /** Without a text it is not delayed anymore */
  delayReason?: string;
}

/** How an episode looks once its draft is saved */
export function withDraft(episode: Episode, draft?: Draft): Episode {
  return draft
    ? {
        ...episode,
        finished: draft.finished ?? episode.finished,
        delayReason:
          draft.delayReason === undefined
            ? episode.delayReason
            : draft.delayReason || null,
        statuses: episode.statuses.map((status) => ({
          ...status,
          finished: draft.statuses[status.role.key] ?? status.finished,
        })),
      }
    : episode;
}

/** The change that turns an episode into how it should be, and how many things that are */
export function difference(from: Episode, to: Episode) {
  const before = new Map(from.statuses.map(({ role, finished }) => [role.key, finished]));
  const statuses = to.statuses
    .filter(({ role, finished }) => before.get(role.key) === !finished)
    .map(({ role, finished }) => ({ role: role.key, finished }));
  const isReleased = from.finished !== to.finished;
  const isDelayed = from.delayReason !== to.delayReason;

  return {
    count: statuses.length + Number(isReleased) + Number(isDelayed),
    change: {
      number: from.number,
      ...(statuses.length > 0 && { statuses }),
      ...(isReleased && { finished: to.finished }),
      // Undoing a release removes its link
      ...(isReleased && to.finished && to.releaseUrl && { releaseUrl: to.releaseUrl }),
      ...(isDelayed &&
        (to.delayReason ? { delayReason: to.delayReason } : { unsetDelay: true })),
    },
  };
}
