/** Read secrets from the address and take them out of it, so they do not stay in the history */
export function useSecretQuery<K extends string>(...keys: K[]): Record<K, string> {
  const { query } = useRoute();
  const values = keys.map((key) => [key, [query[key]].flat()[0] ?? ""]);

  onMounted(() => {
    window.history.replaceState(window.history.state, "", window.location.pathname);
  });

  return Object.fromEntries(values);
}
