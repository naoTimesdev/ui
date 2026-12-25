export function useCopy() {
  const { t } = useI18n();
  const { tell, fail } = useNotice();

  return async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      tell(t("common.copied"));
    } catch (error) {
      fail(error);
    }
  };
}
