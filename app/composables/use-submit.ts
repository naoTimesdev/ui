/** Run what a form does, once at a time, and keep its error next to the form */
export function useSubmit(run: () => Promise<unknown>) {
  const { errorText } = useNotice();
  const pending = ref(false);
  const error = ref<string>();

  async function submit() {
    if (pending.value) {
      return;
    }

    pending.value = true;
    error.value = undefined;

    try {
      await run();
    } catch (cause) {
      error.value = errorText(cause);
    } finally {
      pending.value = false;
    }
  }

  return { pending, error, submit };
}
