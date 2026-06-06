---
name: interactive-3d-album
description: Interactive 3D Album Skill. Use this skill to generate a reusable React + Vite + GSAP + CSS 3D interactive photo album for couple albums, graduation albums, travel albums, anniversary albums, memory galleries, and Vercel deployment. It accepts photos and optional music folders, prepares optimized images, generates photoDetails, builds the project, and can deploy to Vercel.
---

# Interactive 3D Album Skill

## What This Skill Does

This skill creates a new 3D interactive album project from user-provided assets.

Output:

- React + Vite + GSAP + CSS 3D album website
- optimized photo loading with original-image fallback
- optional background music from `bg.mp3`
- Vercel-ready build output

Suitable for:

- 情侣相册
- 毕业相册
- 旅游相册
- 纪念日相册
- 家庭纪念相册
- 个人回忆相册

## Required Inputs

The user should provide:

- `photos/`: jpg, jpeg, png, heic
- `music/`: optional music folder

Music behavior:

- Default expected file: `bg.mp3`
- If `bg.mp3` is missing, the page must still run without errors.

## Core Album Scenes

Preserve these scenes from the template:

- Cover Space
- Draw Corridor
- Interactive Wall
- Flip Memory Cards

Also preserve:

- DetailModal
- ParticleBackground
- photoDetails
- optimized image loading
- Vercel deployment flow

Do not redesign or rebuild the album unless the user explicitly asks.

## Folder Contents

This skill folder contains:

- `template/`: the reusable React + Vite album project
- `scripts/`: asset-preparation scripts copied from the template
- `examples/`: small examples for expected assets and generated text
- `usage.md`: step-by-step user workflow
- `README.md`: simple user-facing explanation

## Automatic Workflow

When creating a new album:

1. Check source assets.
2. Copy `template/` into the new project folder.
3. Copy user photos into `new-project/public/photos/`.
4. Copy `music/bg.mp3` into `new-project/public/music/bg.mp3` if present.
5. Run `npm install`.
6. Run `npm run prepare:album`.
7. The template then runs:
   - `prepare-photos`
   - `generate-photo-details`
   - `check-assets`
8. Run `npm run build`.
9. Optionally deploy to Vercel.

## Available Scripts

The template package scripts are:

```bash
npm run prepare:photos
npm run generate:details
npm run check:assets
npm run prepare:album
npm run build
npm run preview
```

Root skill scripts mirror the template scripts:

- `scripts/prepare-photos.js`
- `scripts/generate-photo-details.js`
- `scripts/check-assets.js`

Use the template npm scripts inside the generated project for normal work.

## Photo Processing

`prepare-photos.js`:

- reads `public/photos/`
- accepts jpg, jpeg, png, heic
- sorts files naturally by filename
- generates numbered originals: `public/photos/1.jpg`, `2.jpg`, ...
- generates optimized images: `public/photos/optimized/1.jpg`, `2.jpg`, ...
- uses macOS `sips` when available
- writes `public/photos/.album-manifest.json`

## Detail Generation

`generate-photo-details.js`:

- detects the photo count
- writes `src/generatedAlbumData.js`
- creates default title/date/description for every photo

Users can edit `src/generatedAlbumData.js` after generation.

## Asset Checks

`check-assets.js`:

- verifies numbered original photos exist
- verifies optimized photos exist
- warns if `public/music/bg.mp3` is missing
- fails only when required photos are missing

## Vercel Deployment

For production deployment:

```bash
npx vercel --prod
```

Use these settings if Vercel asks:

- Framework Preset: Vite
- Install Command: `npm install`
- Build Command: `npm run build`
- Output Directory: `dist`

## Common Fixes

- No photos: put photos in `public/photos/`, then run `npm run prepare:album`.
- Empty cards: run `npm run check:assets`.
- HEIC cannot convert: run on macOS, or convert HEIC to JPG first.
- No music: put `bg.mp3` in `public/music/`; missing music is allowed.
- Vercel build fails: run `npm run build` locally first and fix the shown error.
