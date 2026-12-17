# Grade Calculator for ManageBac

A Chrome extension that adds an overlay to your ManageBac grades page and predicts your IB grade (1-7) using the official IB grade boundaries.

- Weightings are editable and saved separately for each class
- Boundaries default to the IB May 2026 (M26) session and are user-adjustable
- Grade Hub: click the toolbar icon to see every class's grade, weighted percentage, distance to the next grade and your total out of 42
- Scores and settings are handled locally in your browser. The only thing ever sent is feedback you choose to write and send

Not affiliated with or endorsed by ManageBac or the International Baccalaureate.

## Development

```bash
npm install
npm run build       # bundles to dist/
npm run watch       # rebuild on change
npm run typecheck
npm test
npm run package     # builds and zips dist/ into release/ for the Chrome Web Store
```

Load it in Chrome: `chrome://extensions` → enable Developer mode → Load unpacked → select the `dist/` folder.

## Grade Hub

Opening a class's tasks page saves a small summary of it (name, level, predicted grade, percentage, gap to the next grade, time, page address) in `chrome.storage.local` under `snapshot:<classId>`. The toolbar popup (`popup.html`, `src/popup/`) reads those summaries and shows them with a total out of 42. ManageBac has no grades API, so a class only appears once its tasks page has been opened. A service worker (`src/background/`) shows a "NEW" badge on the icon, and a one-time card on ManageBac pages (`src/ui/hub-notice.ts`), until the hub has been opened or the card dismissed.

## Stack

TypeScript (bundled with esbuild), Manifest V3, Vitest for tests. A Python script (added later) converts the IB boundaries PDF into JSON at build time; it is not part of the shipped extension.

## Feedback form

The in-panel feedback screen posts to the endpoint set in `FEEDBACK_URL` in `src/config.ts` (a Formspree form).

## Chrome Web Store

Listing text and permission justifications are in `store/LISTING.md`, the privacy policy is in `store/PRIVACY.md`, and screenshots are in `store/screenshots/`.

## Font

The interface uses Nunito, bundled in `fonts/` under the SIL Open Font License (`fonts/OFL.txt`). It is loaded from inside the extension, so no request is made to any font service.