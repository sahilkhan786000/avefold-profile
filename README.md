# Sahil Khan — Developer Profile

A responsive, single-file developer profile built with HTML, CSS and vanilla JavaScript. It includes a résumé, an interactive 3D identity card and a narrated profile tour.

## Run locally

Open `index.html` in a modern browser. No installation, build step or API key is required.

For browser features that require a secure context, serve the folder from localhost. For example, if Python is installed, run:

```sh
python -m http.server 8000
```

Then open `http://localhost:8000`. Stop the server with Ctrl+C.

## Features

- Responsive profile with experience, projects, skills, education and contact details
- Mouse-driven 3D tilt and spotlight with simplified touch effects
- Light and dark themes with localStorage persistence and system preference support
- Copy introduction button with success or failure feedback
- Guided tour with subtitles, progress, chapter navigation and voice controls
- Native browser speech synthesis with voice selection where available
- Keyboard controls and reduced-motion styling

The guide uses predefined résumé content and the browser's speech engine. It does not call an external AI service.

## Screenshots

### Developer profile · Dark mode

![Developer profile card in dark mode](screenshots/profile-dark.png)

### Backend experience

![Résumé section showing backend engineering experience](screenshots/experience.png)

### AI profile guide

![Narrated profile guide with progress, subtitles and voice controls](screenshots/profile-guide.png)

## Tests

With Node.js 18 or newer installed, run:

```sh
node --test profile.test.cjs tour.test.cjs
```

These tests simulate browser APIs to check theme persistence, clipboard fallbacks and tour playback controls. For visual testing, resize the browser and try the theme, copy and tour controls.

## Files

- `index.html` contains the page, styles and scripts.
- `profile.test.cjs` tests theme and clipboard behavior.
- `tour.test.cjs` tests guided tour behavior.

## Browser notes

Available voices and word-boundary highlighting depend on the browser and operating system. If speech is unavailable, the tour continues with subtitles. Clipboard access depends on browser permissions and context, with a legacy copy fallback.
