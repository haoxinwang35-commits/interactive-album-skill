---
name: interactive-album-template
description: Build a reusable React + Vite 3D interactive photo album from user-provided photos and optional music, generate optimized images and photoDetails, then build or deploy to Vercel. Use when the user wants to create a new Memory Galaxy style album with Cover Space, Draw Corridor, Interactive Wall, Flip Memory Cards, DetailModal, ParticleBackground, optimized image fallback, and Vercel deployment.
---

# Interactive Album Template

Use this skill when creating a new 3D interactive album based on this template.

## Inputs

Expected user assets:

- `photos/` or `public/photos/`: jpg, jpeg, png, heic.
- `music/` or `public/music/`: optional `bg.mp3`.

If the user gives plain `photos/` and `music/` folders, copy their contents into:

- `public/photos/`
- `public/music/`

Do not copy photos into `public/photos/optimized/`; that folder is generated.

## Core Capabilities To Preserve

Keep these modules and behavior unless the user explicitly asks for design changes:

- Cover Space
- Draw Corridor
- Interactive Wall
- Flip Memory Cards
- DetailModal
- ParticleBackground
- `photoDetails`
- optimized image first, original fallback second
- missing `bg.mp3` does not break the page
- Vercel build with `npm run build`, output `dist`

## Standard Workflow

1. Create or copy a new project from this template.
2. Put photos into `public/photos/`.
3. Put optional music into `public/music/bg.mp3`.
4. Run:

```bash
npm install
npm run prepare:album
npm run build
```

5. Preview only if the user asks:

```bash
npm run preview
```

6. Deploy:

```bash
npx vercel deploy --prod
```

## Asset Scripts

Run `npm run prepare:album` for normal use. It executes:

- `scripts/prepare-photos.js`
- `scripts/generate-photo-details.js`
- `scripts/check-assets.js`

`prepare-photos.js`:

- reads `public/photos/`
- accepts `.jpg`, `.jpeg`, `.png`, `.heic`
- sorts naturally by filename
- creates numbered `public/photos/1.jpg`, `2.jpg`, ...
- creates optimized `public/photos/optimized/1.jpg`, `2.jpg`, ...
- uses macOS `sips` when available
- writes `public/photos/.album-manifest.json`

`generate-photo-details.js`:

- reads the manifest or generated optimized files
- writes `src/generatedAlbumData.js`
- sets `photoCount`
- creates default `photoDetails`

`check-assets.js`:

- verifies every numbered original and optimized image exists
- warns if `public/music/bg.mp3` is missing
- fails if no valid photos exist

## Editing Details

Generated text lives in:

```text
src/generatedAlbumData.js
```

After running the generator, the user can manually edit titles, dates, and descriptions there.

General album settings still live in:

```text
src/config.js
```

Avoid changing stage logic unless requested. The template already includes the final stable desktop interactions from the source project.

## Common Fixes

- No photos shown: run `npm run prepare:album`; check `src/generatedAlbumData.js` has `photoCount > 0`.
- Empty cards: run `npm run check:assets`; make sure `public/photos/optimized/1.jpg ... N.jpg` exist.
- HEIC fails: run on macOS with `sips`, or convert HEIC to JPG before running the script.
- No music: place `bg.mp3` in `public/music/`; otherwise the page still works.
- Vercel shows blank build: confirm Build Command is `npm run build` and Output Directory is `dist`.

## Vercel Defaults

Use:

- Framework: Vite
- Install Command: `npm install`
- Build Command: `npm run build`
- Output Directory: `dist`
