import type { StatusProject } from "../../app/utils/queries";

interface Season {
  name: string;
  total_data: number;
  data: {
    id: string;
    title: string;
    episode: string;
    airing_time: number | null;
    status: Record<string, boolean>;
    staff: Record<string, string>;
  }[];
}

const SEASONS = ["Winter", "Spring", "Summer", "Fall"];
const KEPT_KEYS = ["TL", "TLC", "TS", "QC"];
// The names are a part of the format
const LONG_KEYS: Record<string, string> = { ENC: "Encode", ED: "Edit", TM: "Timing" };

const roleName = ({ key, name }: { key: string; name: string }) =>
  LONG_KEYS[key] ?? (KEPT_KEYS.includes(key) ? key : name);

/** The next episode of every project, by season: `{"2026_0": {"name": "Winter 2026", ...}}` */
export function toStatus(projects: StatusProject[]): Record<string, Season> {
  const seasons: Record<string, Season> = {};

  for (const project of projects) {
    const [episode] = project.progress;

    if (!episode) {
      continue;
    }

    const date = new Date(episode.scheduledAt ?? project.startTime ?? project.updated);
    const season = Math.floor(((date.getUTCMonth() + 1) % 12) / 3);
    const year = date.getUTCFullYear();
    const group = (seasons[`${year}_${season}`] ??= {
      data: [],
      name: `${SEASONS[season]} ${year}`,
      total_data: 0,
    });

    group.data.push({
      id:
        project.integrations.find(({ kind }) => kind === "PVD_ANILIST")?.id ?? project.id,
      title: project.title,
      episode: String(episode.number),
      airing_time: episode.scheduledAt ? Date.parse(episode.scheduledAt) / 1000 : null,
      status: Object.fromEntries(
        episode.statuses.map(({ role, finished }) => [roleName(role), finished]),
      ),
      staff: Object.fromEntries(
        project.assignees.map(({ role, user }) => {
          const status = episode.statuses.find((item) => item.role.key === role.key);

          return [
            roleName(role),
            (status?.substitute ?? user)?.username ?? "Tidak diketahui",
          ];
        }),
      ),
    });
    group.total_data += 1;
  }

  return seasons;
}
