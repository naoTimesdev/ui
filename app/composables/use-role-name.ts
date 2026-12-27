/** What the API calls the roles that every project starts with (Indonesian by default) */
const DEFAULT_NAMES: Record<string, readonly string[]> = {
  TL: ["Penerjemah", "Translator"],
  TLC: ["Pemeriksa Terjemahan", "Translation Checker"],
  ENC: ["Pengolah Video", "Encoder"],
  ED: ["Penggubah Skrip", "Editor"],
  TM: ["Penata Waktu", "Timer"],
  TS: ["Penata Rias", "Typesetter"],
  QC: ["Pemeriksa Akhir", "Quality Checker"],
};

interface NamedRole {
  key: string;
  name: string;
}

/** The translated name of a role, or its own name if somebody chose that */
export function useRoleName() {
  const { t } = useI18n();

  return (role: NamedRole) =>
    isDefaultRoleName(role.key, role.name)
      ? t(`embed.card.roles.${role.key}`)
      : role.name;
}

export const isDefaultRoleName = (key: string, name: string) =>
  DEFAULT_NAMES[key]?.includes(name) ?? false;

export const defaultRoleName = (key: string) => DEFAULT_NAMES[key]?.[0];
