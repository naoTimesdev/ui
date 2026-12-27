export const RoleColorPalette = {
  // Core show roles
  TL: "role-bg-red",
  TLC: "role-bg-yellow",
  ENC: "role-bg-green",
  ED: "role-bg-blue",
  TM: "role-bg-indigo",
  TS: "role-bg-purple",
  QC: "role-bg-pink",
  // Literature, manga, and game default roles
  PR: "role-bg-amber",
  CL: "role-bg-teal",
  RD: "role-bg-cyan",
  CLRD: "role-bg-teal",
  PRG: "role-bg-sky",
  // Common fansub / scanlation / game roles
  RAW: "role-bg-slate",
  SFX: "role-bg-orange",
  KFX: "role-bg-fuchsia",
  KTIM: "role-bg-violet",
  KTL: "role-bg-rose",
  SONG: "role-bg-violet",
  VFX: "role-bg-fuchsia",
  SCR: "role-bg-sky",
  MUX: "role-bg-lime",
  UP: "role-bg-emerald",
  QA: "role-bg-rose",
};
export const RoleColorFallback = "role-bg-fallback";

/**
 * All the available colors for Embeds
 */
export const ValidAccent = [
  "red",
  "yellow",
  "green",
  "blue",
  "indigo",
  "purple",
  "pink",
  "none",
] as const;
export type ColorAccent = (typeof ValidAccent)[number];

/**
 * All the available locales for Embeds
 */
export const ValidLocales = ["id", "en", "ja", "jv", "su", "ms", "ms-Arab"] as const;
export type AvailableLocalesType = (typeof ValidLocales)[number];
