# Sainath Gandhe, portfolio

A one-page portfolio set in a series of 3D worlds that open into one another as you scroll.

**Live site:** https://my-portfolio-sainath-gandhes-projects.vercel.app

## Built with

- [React](https://react.dev) and TypeScript
- [Vite](https://vite.dev)
- Hand-written WebGL 2 and Canvas, with no 3D or animation library
- Plain CSS

## Run it

Needs Node.js 18.18+, 20.9+, or 21.1 and newer.

```bash
git clone https://github.com/blakestiles/my-portfolio.git
cd my-portfolio
npm ci
npm run dev      # http://localhost:8080
```

`npm run build` writes the site to `dist/`, `npm run preview` serves that build, and `npm run lint` checks the code.

## Where things are

```
index.html          page title, description and share image
public/             résumé, photos, still pictures of the worlds, 404 page
src/data/           the content: profile, projects, skills
src/components/     the sections of the page
src/scene/          the 3D worlds and the drawings on the project screens
src/lib/            small helpers: motion settings, case-study address
src/styles.css      all styles
```

## Changing the content

Projects live in `src/data/projects.ts`. To show a real recording or picture on a project's screen, put the file in `public/` and set its `media`:

```ts
media: { kind: 'video', src: '/my-demo.webm', alt: 'What the video shows' },
```

Without `media`, the project gets its drawn illustration. Roles are in `src/components/Experience.tsx`.

## Fallbacks

Visitors who prefer reduced motion, or whose browser cannot run WebGL 2, get still pictures and the same content.
