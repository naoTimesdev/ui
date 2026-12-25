type Entry = Pick<Episode, "number" | "title">;

/** The name of an episode, a chapter, or whatever a project has */
export const entryName = ({ number, title }: Entry) => title ?? `#${number}`;

// Series and manga get more of them, these are mostly released in one piece
const SINGLE_KINDS: Project["kind"][] = [
  "MOVIES",
  "OVA",
  "BOOKS",
  "GAMES",
  "VISUAL_NOVEL",
];

/** A project without episodes to speak of, so there is no need to number anything */
export const isSingle = (project: Pick<Project, "kind" | "count">) =>
  project.count === 1 && SINGLE_KINDS.includes(project.kind);
