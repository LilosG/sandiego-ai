## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Deploy

Deploy is manual, with no Git auto-build. From the repo root:

```
npm install
npm test
npm run deploy
```

`npm run deploy` builds first, then deploys with the pinned Wrangler
devDependency. Do not deploy a stale `dist/` by running Wrangler alone.
`public/og.png` is the approved share image as a real file. Do not
reintroduce a base64 or postbuild overwrite for it. The production custom
domain in `wrangler.jsonc` is sandiego-ai.com.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
