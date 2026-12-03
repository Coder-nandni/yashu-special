# YASHU — Cinematic Particle Portrait

A full-screen Canvas experience in which thousands of particles assemble into a
rotating rose, disperse into a dimensional sphere, and morph into the original
portrait at `public/assets/portrait.jpg`. The particle portrait then resolves
into the sharp source photograph, framed by a subtle glow, drifting rose
petals, and small floating YASHU particles, followed by the name YASHU.

Background music is loaded from `public/assets/background-music.mp3` at a subtle
volume and loops without visible controls. Playback is attempted on page load
and retried after the first pointer, touch, or keyboard interaction if the
browser blocks autoplay.

## Run locally

```sh
npm install
npm run dev
```

Use `npm run build` to create a production build and `npm run lint` to check the
project.

## Assets

- `public/assets/portrait.jpg` is the original portrait used for the particle
  reconstruction and final photograph.
- `public/assets/background-music.mp3` is the looping background soundtrack.
- `public/assets/reference.mp4` is the supplied visual reference video.
