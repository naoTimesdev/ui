/** The current time for texts like "3 hours ago" */
export const useMinute = () =>
  useNow({ scheduler: (update) => useIntervalFn(update, 30_000) });
