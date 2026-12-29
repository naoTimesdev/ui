/** From the lowest to the highest */
export const PRIVILEGES: Privilege[] = ["PROJECT_MANAGER", "MANAGER", "ADMIN", "OWNER"];

/** The servers of the user, and what they may do there */
export const useServers = defineStore("servers", () => {
  const auth = useAuth();
  const servers = shallowRef<UserServer[]>([]);
  // Empty means all of them
  const activeId = useLocalStorage("naotimesui.server", "");
  const active = computed(() =>
    servers.value.length === 1
      ? servers.value[0]
      : servers.value.find(({ id }) => id === activeId.value),
  );

  let latest = 0;

  async function load() {
    const current = ++latest;
    const found = await auth.request(ServersQuery, {
      active: activeId.value ? [activeId.value] : [],
    });

    if (current !== latest) {
      return;
    }

    // Admins can open every server, also one that is not on the first page
    servers.value = [
      ...found.servers.nodes,
      ...found.active.nodes.filter(
        ({ id }) => !found.servers.nodes.some((server) => server.id === id),
      ),
    ];
  }

  watch(activeId, (id) => {
    if (id && !servers.value.some((server) => server.id === id)) {
      // The list only stays as it was if this fails
      load().catch(() => undefined);
    }
  });

  // Someone else can log in without reloading the page
  watch(
    () => auth.user?.id,
    () => {
      servers.value = [];
    },
  );

  const membership = (serverId: string) =>
    servers.value
      .find(({ id }) => id === serverId)
      ?.owners.find((owner) => owner.user.id === auth.user?.id);

  // The API refuses everything else too, these only hide what would not work

  function isAtLeast(serverId: string, minimum: Privilege) {
    const own = membership(serverId)?.privilege;

    return (
      (auth.user !== undefined && auth.user.kind !== "USER") ||
      (own !== undefined && PRIVILEGES.indexOf(own) >= PRIVILEGES.indexOf(minimum))
    );
  }

  /** Also of an archived project, where only the status can be changed */
  const canChangeStatus = (project: Project) =>
    isAtLeast(project.creator.id, "MANAGER") ||
    membership(project.creator.id)?.extras.includes(project.id) === true;

  const canManage = (project: Project) =>
    project.status !== "ARCHIVED" && canChangeStatus(project);

  const isMe = (user?: { id: string } | null) =>
    user !== null && user !== undefined && user.id === auth.user?.id;

  const hasRole = (project: Project, key: string) =>
    project.status !== "ARCHIVED" &&
    project.assignees.some(({ role, user }) => role.key === key && isMe(user));

  const isSubstitute = (project: Project, status?: Episode["statuses"][number]) =>
    project.status !== "ARCHIVED" && isMe(status?.substitute);

  const canMark = (project: Project, status: Episode["statuses"][number]) =>
    canManage(project) ||
    hasRole(project, status.role.key) ||
    isSubstitute(project, status);
  const canRelease = (project: Project, episode?: Episode) =>
    canManage(project) ||
    hasRole(project, "QC") ||
    isSubstitute(
      project,
      episode?.statuses.find(({ role }) => role.key === "QC"),
    );

  return {
    servers,
    activeId,
    active,
    load,
    isAtLeast,
    canChangeStatus,
    canManage,
    canMark,
    canRelease,
  };
});
