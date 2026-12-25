/** What the admins wrote, the newest first */
export function useNews() {
  const auth = useAuth();
  const news = useState<News[] | undefined>("news", () => shallowRef());

  async function load() {
    // shortcut: all of them at once, add pages if there are ever more than 100
    news.value = (await auth.request(NewsQuery)).news;
  }

  return { news, load };
}
