/** Finds people in the Discord server that is linked to a server here */
export function useDiscordPeople(serverId: string, search: Ref<string>) {
  const auth = useAuth();
  /** `null` if the API cannot look there, then only an ID works */
  const found = shallowRef<DiscordPerson[] | null>();
  const isSearching = ref(false);
  let latest = 0;

  const isId = computed(() => /^\d{15,20}$/.test(search.value.trim()));
  const needsId = computed(
    () => !isId.value && (found.value === null || found.value?.length === 0),
  );

  async function find() {
    const query = search.value.trim();
    const current = ++latest;

    if (!query || isId.value) {
      found.value = undefined;
      isSearching.value = false;

      return;
    }

    isSearching.value = true;

    const answer = await auth
      .request(DiscordMembersQuery, { id: serverId, search: query })
      .catch(() => undefined);

    // Typing on makes older answers useless
    if (current === latest) {
      found.value = answer?.servers.nodes[0]?.discordMembers ?? null;
      isSearching.value = false;
    }
  }

  /** Someone new gets an account that waits for them to log in */
  async function ensure(discordId: string, name: string): Promise<Person> {
    const { ensureDiscordUser } = await auth.request(EnsurePersonMutation, {
      discordId,
      name,
      serverId,
    });

    return ensureDiscordUser;
  }

  watchDebounced(search, find, { debounce: 250 });

  return { found, isSearching, isId, needsId, ensure };
}
