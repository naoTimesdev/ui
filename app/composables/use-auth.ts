import type { TadaDocumentNode } from "gql.tada";

/** The session of the user, and requests to the API with it */
export const useAuth = defineStore("auth", () => {
  const { apiUrl } = useRuntimeConfig().public;

  // In the local storage, so that every tab has the same session
  const token = useLocalStorage<string | null>("naotimesui.token", null);
  const refreshToken = useLocalStorage<string | null>("naotimesui.refresh", null);
  const user = shallowRef<CurrentUser>();
  let refreshing: Promise<boolean> | undefined;

  function end() {
    token.value = null;
    refreshToken.value = null;
  }

  // Also when another tab logs out
  watch(token, (value) => {
    if (!value && user.value) {
      user.value = undefined;
      navigateTo("/");
    }
  });

  function start(session: Session) {
    token.value = session.token;
    refreshToken.value = session.refreshToken ?? refreshToken.value;
    user.value = session.user;
  }

  /** Get a new token once the old one has expired, `false` means the session is over */
  async function refresh(expired: string): Promise<boolean> {
    if (token.value !== expired) {
      // Another request or tab was first
      return token.value !== null;
    }

    if (!refreshToken.value) {
      return false;
    }

    const { headers } = await postGraphQL(
      apiUrl,
      PingQuery,
      {},
      { "X-Refresh-Token": refreshToken.value },
    );
    const refreshed = headers.get("X-Refreshed-Token");

    if (refreshed) {
      token.value = refreshed;
    }

    return refreshed !== null;
  }

  async function request<R, V>(
    document: TadaDocumentNode<R, V>,
    ...[variables]: Record<string, never> extends V ? [V?] : [V]
  ): Promise<R> {
    const send = async () => {
      const headers: Record<string, string> = token.value
        ? { Authorization: `Bearer ${token.value}` }
        : {};
      const { data } = await postGraphQL(
        apiUrl,
        document,
        variables ?? ({} as V),
        headers,
      );

      return data;
    };
    const used = token.value;

    try {
      return await send();
    } catch (error) {
      const expired = error instanceof ApiError && error.code === ErrorCode.Unauthorized;

      if (!expired || !used) {
        throw error;
      }

      refreshing ??= refresh(used).finally(() => {
        refreshing = undefined;
      });

      if (await refreshing) {
        return await send();
      }

      end();
      throw error;
    }
  }

  /** The user of the saved session, if there is one */
  async function load() {
    if (token.value && !user.value) {
      try {
        user.value = (await request(CurrentQuery)).current.user;
      } catch (error) {
        if (error instanceof ApiError && error.offline) {
          throw error;
        }

        // A session that does not work is no session
        end();
      }
    }

    return user.value;
  }

  async function logout() {
    // The session is gone in this browser even if the server cannot be told
    await request(LogoutMutation).catch(() => {});
    end();
  }

  return { user, token, start, request, load, logout };
});
