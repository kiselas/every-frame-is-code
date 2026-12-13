# Motion Kit changelog

## [1.3.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.3.0) · 2026-12-13

Motion Kit now covers a whole conversation, from casting the speakers to reviewing the final cut. [Try the seven interactive studies](https://kiselas.github.io/every-frame-is-code/examples/) or open `examples/index.html` in the unpacked skill.

### Characters and sound

- In [Coffee in orbit](https://kiselas.github.io/every-frame-is-code/examples/#moon), cast two roles from eight designs. Direct the speaker and listener separately, change the camera and pauses, then save an editable copy of the film.
- In [Cloud storage](https://kiselas.github.io/every-frame-is-code/examples/#dialogue), replace a line with a local recording. Mouth poses, replies and sound cues follow the new timing.
- Voice Studio supports local Qwen3-TTS VoiceDesign and CustomVoice, TeraTTSv2, Supertonic 3 and Piper. Three prepared Russian performances of *Coffee in orbit* are included. See [the audition notes](https://github.com/kiselas/every-frame-is-code/blob/v1.3.0/examples/moon/AUDITION.md) to switch takes.

### Drawing and storytelling

- Explore an exploded camera lens, a miniature bamboo fountain, a watercolour study, a train in five materials and a folding paper village. Each study includes an editable scene and a shot plan.
- Build longer films with chapters, shot timing, music cues and repeatable seeking. [Four Clocks](https://kiselas.github.io/every-frame-is-code/gps/) demonstrates a 90-second explanation.
- Draw with indexed palettes, sprites, dithering and Mode 7. Compose a four-channel score and combine it with demoscene effects as in [Sixteen Colors](https://kiselas.github.io/every-frame-is-code/pixel/).

### Rendering and review

- Render individual shots and chapters, inspect full-size stills and contact sheets, or inline a scene into one offline HTML file.
- Native-size opaque canvases can opt into raw capture. Automatic mode retries the affected chunk as PNG if raw capture fails.
- [Review a local film](https://kiselas.github.io/every-frame-is-code/render/review.html) frame by frame, align notes to the beat map and export timestamps. Compare frames for palette, contrast, grain and line structure. Check bar lengths, circle areas, line coordinates and sector angles against supplied values.
- Reduced the work per pixel for copper bars and voxel skies. Output matched the previous implementation across 384 comparison frames.

### Upgrading from 1.2

The locked renderer requires Node.js 20 or newer. Run `npm ci` in `render/` and make Chrome and FFmpeg available for MP4 export. The bundled films play in a browser with their prepared audio. Generating new voices requires separate Python dependencies and local model weights. See [Voice Studio](https://github.com/kiselas/every-frame-is-code/blob/v1.3.0/33-voice-studio.md).

[Compare 1.2.0 and 1.3.0](https://github.com/kiselas/every-frame-is-code/compare/v1.2.0...v1.3.0) · [Roadmap](https://github.com/kiselas/every-frame-is-code/blob/main/ROADMAP.md)

## [1.2.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.2.0) · 2026-09-25

Added parallel rendering, draft exports and per-frame profiling. Published the demo on GitHub Pages and fixed audio when starting playback partway through the film.

## [1.1.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.1.0) · 2026-09-25

Translated the kit into English and automated ZIP packaging for tagged releases.

## [1.0.0](https://github.com/kiselas/every-frame-is-code/releases/tag/v1.0.0) · 2026-09-25

First packaged skill for code-drawn animation, with the demo film, production guides and MP4 renderer.
