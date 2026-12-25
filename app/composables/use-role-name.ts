/** What the API calls the roles that every project starts with */
const DEFAULT_NAMES: Record<string, string> = {
  TL: "Translator",
  TLC: "Translation Checker",
  ENC: "Encoder",
  ED: "Editor",
  TM: "Timer",
  TS: "Typesetter",
  QC: "Quality Checker",
};

interface NamedRole {
  key: string;
  name: string;
}

/** The translated name of a role, or its own name if somebody chose that */
export function useRoleName() {
  const { t } = useI18n();

  return (role: NamedRole) =>
    role.name === DEFAULT_NAMES[role.key] ? t(`embed.card.roles.${role.key}`) : role.name;
}

export const defaultRoleName = (key: string) => DEFAULT_NAMES[key];
