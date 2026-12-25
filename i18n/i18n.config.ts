export default defineI18nConfig(() => ({
  fallbackLocale: { ja: ["en", "id"], default: ["id"] },
  // Not everything is translated in every language yet
  missingWarn: false,
  fallbackWarn: false,
}));
