# Banana Back Reminder

A tiny Electron desktop app with configurable posture reminders:

> Straighten your back, you banana-shaped idiot!

It runs on macOS and Windows through Electron. The app shows a small countdown window and pops up a simple banner from the bottom-right when the timer fires.

## Run locally

```bash
npm install
npm start
```

## Build installers

Build for your current platform:

```bash
npm run build
```

Build a macOS app from macOS:

```bash
npm run build:mac
```

Build a Windows app:

```bash
npm run build:win
```

For the smoothest Windows installer build, run the Windows build on Windows. Cross-building from macOS can require extra tooling depending on the target.

The packaged files are written to `dist/`.
