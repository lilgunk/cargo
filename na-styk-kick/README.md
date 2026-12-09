# NaStyk — „Weszło.” (video + preview)

The animation itself lives in the app: `../src/components/NaStykKick/`.
This folder only renders it to video (Remotion) and builds a standalone preview page.
Both use the same scene and the same timeline (`timeline.ts`, 60 fps, 240 frames = 4 s).

Story: still → big wind-up (leg back and up, heel raised) → toe-poke („z pyra”) → ŁUP! →
the box flies in → the rear door slams (TRZASK!) → the van shakes, dust →
the van squats and drives off to the left → pause → „Weszło.”

## Files in the app component

| File | What |
|---|---|
| `paths.ts` | Vector layers traced from the approved logo (van without the open door, boot, motion lines, wordmark). |
| `timeline.ts` | `sceneAt(frame)` — every moving value as a pure function of the frame. |
| `NaStykKickScene.tsx` | SVG for one frame: whole van (drives off), body (shakes), door (open → edge-on → shut, plate „NA 5TYK”), box, static tyres, boot (+ motion smear), wordmark, ŁUP!/TRZASK!, dust, „Weszło.” |
| `NaStykKick.tsx` | In-app player: transparent, `play()` once per call, `autoPlay`, `onComplete`; `prefers-reduced-motion` → final frame. |

Used on the home page (`components/Dashboard`, banner; click = kick again) and on the sign-in page.

## Rebuild

```
npm install
npm run render          # ../na-styk-kick.mp4  (H.264, 1920×1080, 60 fps, no audio)
npm run build:preview   # ../na-styk-kick-preview.html (button „Odtwórz ponownie”)
```

`remotion.config.ts` and `preview/build.mjs` alias `react` to this folder's copy, so the
component from `../src` and Remotion share one React.

## Geometry check

The toe must touch the dented cardboard but never go through it. Contact offsets in
`timeline.ts` (`BOOT_CONTACT`, `BOOT_PRESS`) were found by testing the boot outline from the
logo against the box outline for every frame: no overlap anywhere, ≤ 0.5 px gap on
frames 54–57.
