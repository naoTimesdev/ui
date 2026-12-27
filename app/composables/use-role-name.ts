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

interface RoleTranslation {
  locale: string;
  name: string;
}

interface NamedRole {
  key: string;
  name: string;
  translations?: readonly RoleTranslation[] | null;
}

const normalizeLocale = (tag: string) => tag.trim().toLowerCase().replaceAll("_", "-");

function findTranslation(
  translations: readonly RoleTranslation[] | null | undefined,
  locale: string,
): string | undefined {
  if (!translations?.length) {
    return undefined;
  }

  const target = normalizeLocale(locale);
  const exact = translations.find((item) => normalizeLocale(item.locale) === target);

  if (exact) {
    return exact.name;
  }

  const base = target.split("-")[0];

  return (
    translations.find((item) => normalizeLocale(item.locale) === base)?.name ??
    translations.find((item) => normalizeLocale(item.locale).split("-")[0] === base)?.name
  );
}

/** The translated name of a role, or its own name if somebody chose that */
export function useRoleName() {
  const { t, locale } = useI18n();

  return (role: NamedRole) =>
    findTranslation(role.translations, locale.value) ??
    (isDefaultRoleName(role.key, role.name)
      ? t(`embed.card.roles.${role.key}`)
      : role.name);
}

export const isDefaultRoleName = (key: string, name: string) =>
  DEFAULT_NAMES[key]?.includes(name) ?? false;

export const defaultRoleName = (key: string) => DEFAULT_NAMES[key]?.[0];
