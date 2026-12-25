/** The channels of a Discord server. `null` means that people have to type an ID. */
export function useChannels(serverId: string) {
  const auth = useAuth();
  const channels = shallowRef<DiscordChannel[] | null>();

  async function load() {
    try {
      const { servers } = await auth.request(ChannelsQuery, { id: serverId });

      channels.value = servers.nodes[0]?.discordChannels ?? null;
    } catch {
      channels.value = null;
    }
  }

  return { channels, load };
}
