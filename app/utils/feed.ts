/** The parts of a Discord embed that can have a template */
export const emptyEmbed = () => ({
  title: "",
  description: "",
  url: "",
  image: "",
  thumbnail: "",
  author: "",
  authorImage: "",
  footer: "",
  footerImage: "",
});
export type FeedEmbedText = ReturnType<typeof emptyEmbed>;
