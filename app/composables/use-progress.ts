/** What people do most: mark a role as done, and release an episode */
export function useProgress(
  project: Readonly<Ref<Project>>,
  onChange: (episodes: Episode[], updated: string) => void,
) {
  const auth = useAuth();
  const { t } = useI18n();
  const { tell, fail } = useNotice();
  const pending = ref(false);
  let last: Promise<unknown> = Promise.resolve();

  async function send(change: {
    number: number;
    finished?: boolean;
    statuses?: { role: string; finished: boolean }[];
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
    last = last.then(() => send({ number, statuses: [{ role, finished }] }));
  }

  async function release(episode: Episode, finished: boolean) {
    const { number } = episode;

    if (pending.value) {
      return;
    }

    pending.value = true;
    await last;

    const done = await send({ number, finished });

    pending.value = false;

    if (done) {
      const text = finished ? "progress.released" : "progress.unreleased";
      const title = isSingle(project.value)
        ? project.value.title
        : `${project.value.title} ${entryName(episode)}`;

      tell(t(text, { title }), () => send({ number, finished: !finished }));
    }
  }

  return { pending, mark, release };
}
