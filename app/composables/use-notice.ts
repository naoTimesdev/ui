interface Notice {
  text: string;
  error: boolean;
  undo?: () => void;
}

/** One short message at the bottom of the page, about what just happened */
export function useNotice() {
  const notice = useState<Notice | undefined>("notice", () => shallowRef());
  const { t, te } = useI18n();

  function errorText(error: unknown) {
    if (!(error instanceof ApiError)) {
      return error instanceof Error ? error.message : String(error);
    }

    const key = `errors.${error.offline ? "offline" : error.code}`;

    return te(key, "id") ? t(key) : error.message;
  }

  return {
    notice,
    errorText,
    tell: (text: string, undo?: () => void) => {
      notice.value = { text, error: false, undo };
    },
    fail: (error: unknown) => {
      notice.value = { text: errorText(error), error: true };
    },
  };
}
