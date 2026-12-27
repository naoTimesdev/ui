/** What the API calls the roles that every project starts with (from showtimes_i18n; Indonesian by default) */
const DEFAULT_NAMES: Record<string, readonly string[]> = {
  TL: ["Penerjemah", "Translator", "翻訳者"],
  TLC: [
    "Pemeriksa Penerjemah",
    "Pemeriksa Terjemahan",
    "Translation Checker",
    "翻訳チェッカー",
  ],
  ENC: ["Pengolah Video", "Encoder", "エンコーダー"],
  ED: ["Penggubah Skrip", "Editor", "編集者"],
  TM: ["Penata Waktu", "Timer", "タイマー"],
  TS: ["Penata Rias", "Typesetter", "組版者"],
  QC: ["Pemeriksa Akhir", "Quality Checker", "品質チェッカー"],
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
