/** The full address of an image of the server */
export const imageUrl = (path: string) =>
  new URL(path, useRuntimeConfig().public.cdnUrl).toString();

/** Shown in place of an avatar */
export const initials = (name: string) =>
  [...name].slice(0, 2).join("").toLocaleUpperCase();

/** The picture someone chose. Everyone else has the same one, their initials say more than that */
export const avatarUrl = (image?: { url: string } | null) =>
  image && !image.url.endsWith("/default.png") ? imageUrl(image.url) : undefined;

/** For CSS, of how the API and Discord have colors */
export const hexColor = (color: number) => `#${color.toString(16).padStart(6, "0")}`;
