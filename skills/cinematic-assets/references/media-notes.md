# Media Processing Notes

`scripts/media.mjs` implements every command below; this file explains the choices so you can tune them.

## Scrub encode

H.264, `-g 8 -keyint_min 8` (a keyframe every 8 frames, so every scroll position seeks cleanly), `-pix_fmt yuv420p -movflags +faststart -an`, `-preset slow`. Two variants: 1920 wide (budget 6 MB for Tier 1, 14 MB for Tier 2) and 1280 wide (about 60 percent of that). The page picks by viewport width.

**The compression fork by footage type** (`--profile`):
- `busy`: particles or full-frame texture hide artifacts; start at crf 25, 1728 wide.
- `smooth`: gradients band (stair-steps) when pushed; stay near crf 18 to 20 and check the calm frames.
- `default`: crf 20.

The script steps crf up by 2 (at most 3 times) when a variant exceeds its budget, and never touches keyframe density. Judge artifacts by scrubbing, not by pausing: artifacts that survive a freeze-frame vanish in motion on busy footage.

**Multiple inputs** are concatenated inside one filter and encoded once, so the joins cannot mismatch. `--xfade 0.25` crossfades each join instead (the offset math is handled by the script from the probed durations).

**Tail trim** (`--trim <seconds>`): when the shot is good but drifts back into motion at the end, cut at the last steady frame instead of re-rolling. The page maps scroll to progress, not seconds, so a shorter clip costs nothing. `inspect` suggests the point.

## The ending-rest check

`inspect` differences each frame against the previous one (`tblend=all_mode=difference,signalstats`) and reads the average brightness: a motion curve. An arrival rises then falls back near its starting level; a drift stays high to the end. `rests` is true when the last 10 percent of frames is calm relative to the peak.

## Procedural hero frames (default provider)

`hero-still --poster <p0.png> --ending <p1.png> --mode procedural` writes the poster and ending image sets at 640, 960, 1280 and 1920 wide (AVIF, WebP, JPEG). The poster is the scene's first frame: it is the LCP image and what the visitor sees until the scene takes over, so the hand-over is invisible. The ending (the core) is the static hero and the Open Graph image. No video is encoded.

## Frame sequences (Blender) and external clips

`sequence` turns numbered PNG frames into a near-lossless mp4 (crf 12) that `scrub` then encodes once. `inspect` writes `watermark-corners.png` (the four corners of the middle frame, enlarged 3x) and `scrub` refuses without `--confirm-clean`: this tooling never crops, blurs or masks anything.

## Posters and ending frame

The first and last frames of the 1920 encode become `poster` and `ending` image sets (1280 and 1920 wide). The ending frame is a free on-brand asset for the static hero and lower sections.

## Stills, screenshots, portrait

- Never upscale: a width larger than the source is clamped to the source width.
- Photographic stills: JPEG q 3, WebP quality 82, AVIF crf 32 (when the ffmpeg build has libaom or SVT-AV1). Target 200 KB or less per file at 1920.
- Screenshots and UI: same pipeline but WebP is lossless-ish (quality 90); sharp edges matter.
- Portrait: crop (optional) and Lanczos resize only; JPEG q 2, WebP quality 92, AVIF crf 22. `-map_metadata -1` strips EXIF (location data never ships). SSIM of each output against the identically cropped and scaled source must be 0.98 or higher, and the minimum is written to the manifest. A file that cannot be verified does not ship: ffmpeg builds before 7.0 write AVIF but cannot decode it, so the portrait then ships WebP and JPEG only (noted in the SSIM report).

## Screen recordings

H.264 crf 23, at most 1600 wide, faststart, audio stripped unless `--keep-audio`. The page plays them only when the visitor clicks (no autoplay), with a poster from the first frame.

## Folder discipline

Raw generations and review frames stay in `.portfolio/raw/` and `.portfolio/review/` (git-ignored, outside `public/`). Only processed files enter `public/media/`.
