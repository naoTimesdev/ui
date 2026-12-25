# naoTimesUI

The web panel of naoTimes Showtimes, built with Nuxt. It needs the API of
[showtimes-rs](https://github.com/naoTimesdev/showtimes-rs).

## Development

Needs Node.js 24.15 or newer and [pnpm](https://pnpm.io).

```bash
cp .env.example .env   # then fill it in
pnpm install
pnpm dev               # http://localhost:5561
```

| Command                                      | What it does                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm lint`, `pnpm format`, `pnpm typecheck` | Run these before every commit                                           |
| `pnpm test`                                  | Tests                                                                   |
| `pnpm graphql`                               | Update the types and check the queries, after changing `schema.graphql` |

`schema.graphql` comes from the API: `curl $API_URL/_/schema.graphql > schema.graphql`

## Production

```bash
pnpm build
node .output/server/index.mjs   # or: pm2 start ecosystem.config.cjs
```

`API_URL`, `CDN_URL`, `DOMAIN_URL`, `API_PRIVATE_URL` and `API_KEY` are read while building. To change one of them
afterwards set `NUXT_PUBLIC_API_URL`, `NUXT_PUBLIC_CDN_URL`, `NUXT_PUBLIC_DOMAIN_URL`, `NUXT_API_PRIVATE_URL` or
`NUXT_API_PRIVATE_KEY`.

## License

This project is licensed under the [BSD 3-Clause License](https://github.com/naoTimesdev/ui/blob/master/LICENSE).
Originally licensed under the [MIT License](https://github.com/noaione/naoTimesUI/blob/master/LICENSE)
