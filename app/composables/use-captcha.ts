/** The answer of `CaptchaCheck` */
export function useCaptcha() {
  /** `undefined` while there is no answer yet, `null` if the API does not ask for one */
  const token = ref<string | null>();

  /** Each answer works once, so this starts the next one */
  function take() {
    const taken = token.value ?? null;

    if (taken) {
      token.value = undefined;
    }

    return taken;
  }

  return { token, take };
}
