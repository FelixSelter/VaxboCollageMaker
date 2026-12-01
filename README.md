# IKEA Växbo Collage Maker
Unofficial, AI-generated (Claude) fan tool, not affiliated with IKEA. Images never leave the device.

Browser-based collage maker for the IKEA Växbo picture frame. Drag, zoom and rotate photos into each 17×12 cm slot, preview the 0.5 cm print bleed, and export print-ready 18×13 cm PNGs at true photo resolution. Save projects as .vaxboled files. 100% client-side: no uploads. Unofficial, AI-generated, not affiliated with IKEA.

```
pnpm install && pnpm dev      # develop
pnpm build                    # static export in dist/ (relative base, works on any GitHub Pages path)
```

Push to `main` with Pages set to "GitHub Actions" to deploy via `.github/workflows/deploy.yml`.

- Project files: `.vaxboled` (ZIP with `project.json` + original images).
- Export: one 18x13 cm PNG per filled slot. Resolution = effective DPI of the source (never upscaled, capped at 600 dpi), white where the photo does not cover.
- Units in code: 1 unit = 0.01 cm.
