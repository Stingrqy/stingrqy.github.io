# Portfolio

My portfolio at [stingrqy.github.io](https://stingrqy.github.io), built with [Astro](https://astro.build). Pushing to `main` deploys it.

```bash
npm install
npm run dev
```

## Where things are

- `src/content/projects/`: one Markdown file per project
- `src/components/Board.astro`: the circuit board on the home page, for desktop and phone
- `src/components/WiredBoard.astro`: the boards behind Projects, About and Contact
- `src/components/Sheet.astro`: the schematic sheet behind each project
- `src/scripts/followCable.ts`: the slide along a cable between pages
- `public/images/`: photos, one folder per project

## Adding a project

1. Add a Markdown file to `src/content/projects/`. The fields at the top are listed in `src/content/config.ts`.
2. To put it on the home page, add it to both `parts` and `phoneParts` in `Board.astro`.
