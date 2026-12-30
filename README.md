# Portfolio

My portfolio at [stingrqy.github.io](https://stingrqy.github.io), built with [Astro](https://astro.build). Pushing to `main` deploys it. Search engines are asked not to list it; to change that, remove the `robots` tag in `src/components/Layout.astro` and the resume rule in `public/robots.txt`.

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
- `src/pages/resume.astro`: the resume page; everything in `public/Nathan_Wu_Resume.pdf` in the same words, plus older work
- `src/structuredData.ts`: facts about me for tools that open a page; update it with the resume
- `public/images/`: photos, one folder per project

## Adding a project

1. Add a Markdown file to `src/content/projects/`. The fields at the top are listed in `src/content/config.ts`.
2. To put it on the home page, add it to both `parts` and `phoneParts` in `Board.astro`.
