/** Go to Discord to connect it, or to allow what we ask for since then. Returns to this page. */
export function useDiscordConnect() {
  const auth = useAuth();
  const route = useRoute();

  return useSubmit(async () => {
    const { discordConnectUrl } = await auth.request(DiscordConnectUrlMutation);

    leaveForDiscord(discordConnectUrl, "connect", route.fullPath);
  });
}
