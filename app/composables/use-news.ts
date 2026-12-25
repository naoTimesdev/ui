/** The titles of the latest news, and if there are any that this person has not seen */
export function useNews() {
  const auth = useAuth();
  const latest = useState<NewsTitle[]>("news", () => shallowRef([]));
  // The date of the newest one that was seen
  const seen = useLocalStorage("naotimesui.news-seen", "", {
    writeDefaults: false,
  });

  const unread = computed(() => {
    const [newest] = latest.value;

    // Without a valid date nothing was seen yet
    return newest && !(Date.parse(seen.value) >= Date.parse(newest.publishedAt))
      ? newest
      : undefined;
  });

  async function load() {
    latest.value = (await auth.request(LatestNewsQuery)).news;
  }

  function markSeen() {
    if (unread.value) {
      seen.value = unread.value.publishedAt;
    }
  }

  return { latest, unread, load, markSeen };
}
