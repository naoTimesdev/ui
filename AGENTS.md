# AGENTS.md

Guidelines for coding agents (and people) working in this repository.

The web panel of naoTimes Showtimes: Nuxt 4, Tailwind 4, reka-ui. Everything comes from the GraphQL API of
`../showtimes-rs`, whose `docs/` holds the plan for all repositories. What is missing here is in its
`docs/07-ui-backlog.md`.

## Commands

See [README.md](README.md). Run `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm graphql` and `pnpm test` before every
commit that touches code. oxlint only checks the scripts of Vue files, `pnpm typecheck` also covers the templates.

## Code

- Queries live in `app/utils/queries.ts`, requests go through `useAuth().request`. Do not write types for answers by hand.
- The login is in `HttpOnly` cookies that the API sets. Never ask for a token or store one in the browser.
- The server decides what someone may do. `useServers` only hides what would be refused.
- Texts go in every file of `i18n/locales`, a test checks that none is missing. `ms-Arab` reads from right to left: use
  `ms-`, `pe-` and `text-start`, not `ml-`, `pr-` and `text-left`.
- Errors of the API are shown by their code, `errors.<code>` in the texts.
- Only `/embed` is rendered on the server, and only it may use `apiPrivateKey`. Never put a secret in `runtimeConfig.public`.
- Sections go in `UIPanel`, rows of it with `flush`. Use `EmptyState`, `LoadingBlocks`, `SearchInput` and `NameAvatar`
  instead of new markup. The pink (`primary`) is only for the main button, where someone is, and progress.
- A button gets its icon with `icon="…"`, a name from Lucide.
- A checkbox that changes something else first: no `@click.prevent`, the browser puts it back after Vue has changed it. Set
  `checked` in `@change`, as in `SingleProgress`.
- Motion only with `transform` and `opacity`, and none with `prefers-reduced-motion`.
- A link is only as wide as its text: in a flex column it needs `self-start` or `self-center`.
- What people will notice goes in `CHANGELOG.md`, in Indonesian. The dashboard shows it.
- Do the most important thing in the most direct way. No taglines or explanations nobody asked for.

## Git

- Work on `refactor/full-api`, never directly on `master`.
- Agents may commit on their own when a piece of work is finished and passing.
- Use [Conventional Commits](https://www.conventionalcommits.org), one logical change per commit, subject line only. Add
  a body sparingly.
- No `Co-Authored-By` or "generated with" lines.
- Commits are signed. If signing fails, leave the work uncommitted and say so.
- Stage explicit paths. Do not push, open pull requests or merge unless asked.
- Never commit `.env`.
