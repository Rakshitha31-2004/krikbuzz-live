# KrikBuzz

KrikBuzz is a responsive cricket matchday dashboard built with React and Vite. It brings a featured match, searchable fixtures, league standings, and cricket stories into one interface.

## Features

- Overview, Matches, Teams, and News sections
- Filter fixtures by live, upcoming, and results
- Search teams and venues
- Save or unsave matches
- Match-alert button state and responsive mobile navigation
- Keyboard focus styles and accessible labels for interactive controls
- Clearly labeled sample scores and fixtures

## Run locally

From this directory:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Before sharing changes, run:

```bash
npm run lint
npm run build
```

## Data note

This submission prototype uses sample data defined in `src/App.jsx`. Scores, schedules, standings, match dates, and story timestamps are illustrative—not live or verified cricket data. The interface does not currently connect to a cricket API, persist saved matches, or send notifications. Connect a licensed/authorized data provider and a backend before presenting those capabilities as real.

## Deploy

Deploy the `client` directory as a Vite static site with a static hosting provider such as Vercel or Netlify. Use `npm run build` as the build command and `dist` as the output directory. Test the public URL in a private/incognito browser window before submitting it.

## Submission checklist

1. Confirm the official Round 2 brief and make sure this project matches the assigned track and required features.
2. Push the project to a public GitHub repository.
3. Deploy the client and verify its public URL on desktop and mobile.
4. Submit the repository and live URL on the official India AI Open page.
5. Complete the AI walkthrough when the organizers send its link.