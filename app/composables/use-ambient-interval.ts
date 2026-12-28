/** For motion nobody asked for: not in a hidden tab, and not for people who want less of it */
export function useAmbientInterval(callback: () => void, interval: number) {
  const visibility = useDocumentVisibility();
  const motion = usePreferredReducedMotion();
  const { pause, resume } = useIntervalFn(callback, interval, { immediate: false });

  watchImmediate([visibility, motion], () => {
    if (visibility.value === "visible" && motion.value === "no-preference") {
      resume();
    } else {
      pause();
    }
  });
}
