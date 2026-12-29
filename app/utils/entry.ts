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

const AIRING_KINDS: Project["kind"][] = ["SERIES", "MOVIES", "OVA"];

/** Whether a project type uses broadcast wording ("Aired"/"Airs") rather than release wording */
export const usesAiringWording = (kind: Project["kind"]) => AIRING_KINDS.includes(kind);

/** With its project, for where that is not clear */
export function fullName(
  project: Pick<Project, "kind" | "title" | "count">,
  episode: Episode,
): string {
  return isSingle(project) ? project.title : `${project.title} ${entryName(episode)}`;
}

type RoleStatus = Episode["statuses"][number];

/** Who does a role in an episode: someone else only there, or who has it in the project */
export const doerOf = (project: Pick<Project, "assignees">, status: RoleStatus) =>
  status.substitute ??
  project.assignees.find(({ role }) => role.key === status.role.key)?.user ??
  undefined;

/** Same as what the API takes for the link of a release */
export const LINK_PATTERN = "https?://.+";

const PROVIDERS = {
  PVD_ANILIST: "Anilist",
  PVD_TMDB: "TMDB",
  PVD_VNDB: "VNDB",
};

/** Where the schedule came from, and can come from again */
export const providerOf = ({ integrations }: Pick<ProjectDetail, "integrations">) =>
  Object.entries(PROVIDERS).find(([kind]) =>
    integrations.some((integration) => integration.kind === kind),
  )?.[1];
