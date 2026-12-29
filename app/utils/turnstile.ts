interface Turnstile {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}

let loading: Promise<Turnstile> | undefined;

/** The script of Cloudflare, only for the pages with a captcha */
export function loadTurnstile() {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");

    // Cloudflare does not allow a copy of this
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.defer = true;
    script.addEventListener("load", () =>
      resolve((window as unknown as { turnstile: Turnstile }).turnstile),
    );
    script.addEventListener("error", () => {
      script.remove();
      loading = undefined;
      reject(new Error("Turnstile was not loaded"));
    });
    document.head.append(script);
  });

  return loading;
}
