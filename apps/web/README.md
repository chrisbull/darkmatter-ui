# Darkmatter UI website

The public home page for Darkmatter UI: one page, built with Next.js 16, React 19 and TypeScript. It lives in `apps/web` as the workspace package `@private/web` and uses the repo's pnpm lockfile.

The site does not install the kit. The kit's registry is local, so a hosted build could not reach it. The controls and app screens here are drawn with the site's own CSS.

## Page layout

Use `dm-container` on each section's inner wrapper and on the not-found page. Never nest wrappers. The page tokens and width rule in `app/base.css` mirror the React stylesheet so the site stays independent. The root catalog test checks both copies.

## Run it

Use the Node.js and pnpm versions in the [main README](../../README.md#run-dev-locally). From the repo root:

```sh
pnpm install --frozen-lockfile
pnpm --filter @private/web dev        # http://localhost:4104
```

Both `dev` and `start` run through the same Node launcher on Windows, macOS and Linux. The default is `webPort` from the root `app.json`. Set `PORT` or pass `--port` to Next to override it. Set `NEXT_PUBLIC_SITE_URL` to change the local address in site metadata.

## Check and build it

```sh
pnpm --filter @private/web typecheck
pnpm --filter @private/web build
pnpm --filter @private/web start
```

`pnpm typecheck` and `pnpm build` at the repo root include the site. The root lint run leaves it out.

The build downloads the Schibsted Grotesk font from Google Fonts and serves it from the site, so the build machine needs network access. Visitors' browsers never contact Google.

## Environment variables

| Name | Needed | What it does |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | The public address, such as `https://example.com`. Used in the canonical link, sitemap, robots file and share image. On Vercel the project's production address is used when it isn't set. |

## Deploy on Vercel

Import the repository, set **Root Directory** to `apps/web` and **Framework** to Next.js. No other settings are needed.

## Where things are

- `lib/content.ts`: the sample issues, blocks, commands, board captions and install commands. Headings and paragraphs are in each section's component.
- `lib/site.ts`: name, title, description and address.
- `app/page.tsx`: the order of the sections. Each section is one file in `components/`.
- `app/site.css` and `app/styles/`: the design's CSS, one file per area. `app/base.css` holds the reset and the rules for pinned scenes.

## How the motion works

- `components/scene.tsx` and `lib/engine.ts` run one scroll loop for the page. A scene gets a progress from 0 to 1 and writes styles straight to its elements, without React state.
- `lib/lens.ts` runs the hero's lens. The hero's content is drawn twice, light and dark, and the dark copy is hidden from assistive technology. The loop stops while the hero is off screen.
- `lib/board-layout.ts` works out where each issue sits as the list turns into a board. The server uses it too.
- The server sends the page with the class `still`: everything laid out, nothing moving. A small script removes the class unless the visitor asks for reduced motion, so the page also works without JavaScript. Keep all content in the server HTML.

## Before launch

- The app screens are recreated in HTML and CSS. Swap them for real screenshots.
- Orbit Labs and its issues are made up, and the footer says so. Keep that line for as long as they are on the page.
- The install commands work only once the kit's registry is public.
