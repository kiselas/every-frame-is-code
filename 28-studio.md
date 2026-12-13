# Review a film and test the drawing

## Music and frame notes

Open [Review](render/review.html) in a browser. Choose a local video or audio file. Set the frame rate to the export FPS. Click the timeline, press Space to play, and step with the arrows. Type a note and press Enter. Click a saved note to revisit the cut. **Save JSON** downloads the filename, frame rate and notes in seconds. Notes live in the current page until exported. Frame stepping uses the browser's media time. Use [still.mjs](render/still.mjs) on the original scene for exact source frames.

For a score with a steady pulse, build the existing beat map first.

```bash
node render/beatmap.mjs song.wav song.beats.json --trim trimmed.wav
```

Open the beat map in Review. Select “Trimmed to beat 1” when the film starts at the first downbeat, or “Original track” when it preserves the intro. A positive offset in the readout means the playhead is late. Snap to the closest beat, then play the surrounding second to judge the cue.

In a page, load `runtime/studio.js` and use `Studio.music(map, { trimmed: false })` for the original track. Read `beats`, `downbeats`, `hits` and `nearest(seconds)`. The nearest result includes a zero-based beat index, the time and the signed delta in seconds. Check the first few beats against the music, especially in a quiet intro.

## Adaptive shutter

Use a separate transparent layer for fast geometry. Supply speed in drawing units per second at output size and the FPS of the intended render. Clip the shutter to the shot boundaries so a sample can never cross a cut. Draw labels after the motion pass.

```js
const sweep = Studio.blur(1920, 1080, .5); // reusable half-size buffers
function draw(ctx, t) {
  const count = sweep(ctx, t, {
    fps: 30, speed: 500 * Math.abs(Math.cos(t)), shutter: .5,
    spacing: 1.5, max: 12, start: 0, end: 8
  }, (layer, time) => {
    layer.fillStyle = '#d44324';
    layer.fillRect(910 + 500 * Math.sin(time), 490, 100, 100);
  });
}
```

The shutter is a fraction of a frame, from 0 to 1. `Studio.exposure(t, options)` returns evenly spaced sample centres inside the available exposure. A static layer takes one sample at t. Faster travel takes more, bounded by max. Use the fastest visible point when rotating a part. The painter receives a full-frame coordinate system. Set its own transforms and paint styles inside the callback. At scale 1, [Summit line](examples/craft/film.html) keeps fine grain on the moving train.

## Reference comparison

Compare two stills at the same size, or two video files at matching timecodes. Use a fixed region for a small subject. The crop is x, y, width, height in output pixels. FFmpeg decodes the files locally.

```bash
node render/compare.mjs approved.png revision.png --crop 260,80,480,280
node render/compare.mjs approved.mp4 revision.mp4 0.5 2 4.25
node render/compare.mjs approved.png revision.png --limits limits.json
```

Each JSON result reports both measurements, absolute deltas, the failed metrics and an overall verdict. Exit code 1 indicates a failed comparison or an input error. A limits file overrides only named keys, for example `{"palette":0.08,"lines":0.012}`.

| Metric | Measurement | Default allowed change |
| --- | --- | --- |
| mean | Mean sRGB luma on a 0–1 scale | 0.06 |
| contrast | Standard deviation of luma | 0.05 |
| grain | Mean absolute difference from four neighbours in locally flat areas | 0.012 |
| lines | Fraction of interior pixels on high-contrast boundaries | 0.035 |
| diagonal | Fraction on boundaries with strong gradients along both axes | 0.02 |
| palette | Total variation between two soft 8 × 8 × 8 RGB histograms | 0.20 |

Calibrate against two accepted frames with similar composition. Grain and edge counts depend on compression and scale. A mirror image can pass these checks. Inspect the marked area and the [shot sequence](12-render-qa.md) for staging and meaning.

## Check a chart against its claim

Measure the coordinates actually used by the renderer at the completed pose. Derive `values` independently from the cited facts. Use `Studio.check(claims)` in a page or save the following array as `drawing.json` and run `node render/compare.mjs --claims drawing.json`.

```json
[
  {"id":"volume","type":"bars","values":[1,2,3],"marks":[85,70,55],"baseline":100},
  {"id":"population","type":"circles","values":[1,4],"marks":[12,24]},
  {"id":"trend","type":"line","values":[-2,0,1],"marks":[100,50,25],"domain":[-2,2],"range":[100,0]},
  {"id":"allocation","type":"share","values":[2,1],"marks":[240,120]}
]
```

- **Bars** use endpoints measured from a common baseline. Negative screen direction is fine.
- **Circles** use radii. Four times the value should occupy four times the area.
- **Line** uses plotted coordinates on one linear axis. Check each axis separately when both carry data.
- **Share** uses sector angles in degrees. Values are normalized by their sum.

Bars and circles infer the scale from the largest value. A uniform zoom preserves the claim. Use a line check for a fixed calibrated axis. The default absolute tolerance is 0.5 drawing units or degrees. Change it per claim. A verdict checks the supplied geometry only. It cannot verify the source facts or recover measurements from a raster image.

## Reproduce the checks

```bash
node --test runtime/test/anatomy.test.mjs runtime/test/diorama.test.mjs runtime/test/paint.test.mjs runtime/test/studio.test.mjs
node render/test/studies.check.mjs
```

The browser check uses Chrome, FFmpeg and the dependencies in [render](render/README.md). It checks repeated seeks, the gallery, treatment switching, music alignment, notes and export. Add `--previews` only when intentionally refreshing the four new thumbnails.
