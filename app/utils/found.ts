/** What someone looks for, and where that is found */
export const FOUND_KINDS = {
  ANIME: "ANILIST",
  MANGA: "ANILIST",
  MOVIE: "TMDB",
  VISUAL_NOVEL: "VNDB",
} as const;
export type FoundKind = keyof typeof FOUND_KINDS;

/** Anilist has both of its kinds in the same answer */
export function foundKind({ source, format }: Pick<FoundMedia, "source" | "format">) {
  if (source !== "ANILIST") {
    return source === "TMDB" ? "MOVIE" : "VISUAL_NOVEL";
  }

  return ["MANGA", "LIGHT_NOVEL", "BOOKS"].includes(format) ? "MANGA" : "ANIME";
}

/** The page about it, where it was found */
export function sourcePage(media: Pick<FoundMedia, "source" | "format" | "id">) {
  switch (media.source) {
    case "ANILIST":
      return {
        name: "AniList",
        url: `https://anilist.co/${foundKind(media).toLowerCase()}/${media.id}`,
      };
    case "TMDB":
      return { name: "TMDB", url: `https://www.themoviedb.org/movie/${media.id}` };
    case "VNDB":
      return { name: "VNDB", url: `https://vndb.org/${media.id}` };
  }
}

/** The kind that decides which roles a new project starts with */
export function roleKind(format: FoundMedia["format"]) {
  switch (format) {
    case "MANGA":
      return "MANGA";
    case "LIGHT_NOVEL":
    case "BOOKS":
      return "LITERATURE";
    case "GAMES":
    case "VISUAL_NOVEL":
      return "GAMES";
    default:
      return "SHOWS";
  }
}

/** The romanized and the original title, without what is shown as the title already */
export const otherTitles = ({ title, titles }: Pick<FoundMedia, "title" | "titles">) =>
  [...new Set([titles.romanized, titles.native])].filter(
    (other): other is string => Boolean(other) && other !== title,
  );

/** For an input, empty if the source does not know the exact day */
export const firstDay = (date: FoundMedia["releaseDate"]) =>
  date?.year && date.month && date.day
    ? [date.year, date.month, date.day]
        .map((part) => String(part).padStart(2, "0"))
        .join("-")
    : "";

/** "Part 1", "Part 2" and so on, none without a prefix */
export const partNames = (prefix: string, count: number) =>
  prefix.trim()
    ? Array.from({ length: count }, (_, index) => `${prefix.trim()} ${index + 1}`)
    : [];
