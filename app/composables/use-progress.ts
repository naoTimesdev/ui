/** What people do most: mark a role as done, and release an episode */
export function useProgress(
  project: Readonly<Ref<Project>>,
  onChange: (episodes: Episode[], updated: string) => void,
) {
  const auth = useAuth();
  const { t } = useI18n();
  const { tell, fail } = useNotice();
  const pending = ref(false);
  /** Do not tell the Discord server about it, for corrections */
  const silent = ref(false);
  let last: Promise<unknown> = Promise.resolve();

  async function send(change: {
    number: number;
    finished?: boolean;
    releaseUrl?: string;
    statuses?: { role: string; finished: boolean }[];
    silent: boolean;
  }) {
    try {
      const { updateProject } = await auth.request(UpdateProgressMutation, {
        id: project.value.id,
        progress: [change],
      });

      onChange(updateProject.progress, updateProject.updated);

      return true;
    } catch (error) {
      fail(error);

      return false;
    }
  }

  /** Changes wait for the one before, so that marking many roles quickly keeps all of them */
  function mark(number: number, role: string, finished: boolean) {
    const change = { number, statuses: [{ role, finished }], silent: silent.value };

    last = last.then(async () => {
      const done = await send(change);

      if (done) {
        tell(t(finished ? "progress.roleDone" : "progress.roleUndone", { role }), () => {
          last = last.then(() =>
            send({ ...change, statuses: [{ role, finished: !finished }] }),
          );
        });
      }
    });
  }

  /** Returns if it was saved */
  async function release(episode: Episode, finished: boolean, releaseUrl?: string) {
    const { number } = episode;
    const change = { number, silent: silent.value };

    if (pending.value) {
      return false;
    }

    pending.value = true;
    await last;

    const done = await send({ ...change, finished, ...(releaseUrl && { releaseUrl }) });

    pending.value = false;

    if (done) {
      const text = finished ? "progress.released" : "progress.unreleased";
      const title = fullName(project.value, episode);
      // Releasing it again needs the link that it had
      const before = !finished && episode.releaseUrl;

      tell(t(text, { title }), () =>
        send({ ...change, finished: !finished, ...(before && { releaseUrl: before }) }),
      );
    }

    return done;
  }

  return { pending, silent, mark, release };
}
