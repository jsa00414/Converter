# Shift

A CloudConvert-style file converter. Drop images, audio, or video, pick a target format, and download the result.

## Stack

- **Next.js** (App Router) + TypeScript + Tailwind
- **Sharp** for image conversion (PNG, JPG, WEBP, AVIF, GIF, TIFF) and image → PDF
- **FFmpeg** for audio/video conversion and audio extraction from video

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Requires `ffmpeg` on your `PATH` for audio/video jobs.

## API

### `POST /api/convert`

Multipart form fields:

- `file` — source file
- `targetFormat` — e.g. `webp`, `mp3`, `mp4`

Returns the converted file as an attachment.

### `GET /api/formats`

Lists supported formats. Optional `?source=png` returns valid targets for that source.
