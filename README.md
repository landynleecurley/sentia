# Sentia

An experience-management (XM) platform: it brings in customer feedback from every channel, makes sense of it, and helps teams act on it. This is a portfolio demo that runs on seeded sample data. Nothing is sent anywhere.

**Live demo:** https://sentia.landyncurley.com

![Feedback list, with every response across surveys, review sites and app stores](docs/screenshots/feedback-list.jpg)

## What's in it

- **Feedback.** Every response in one list: surveys by email, SMS, web and in-app, plus reviews from sites such as Google, Trustpilot, Yelp, Tripadvisor and OpenTable, and from the App Store and Google Play. Each row shows where it came from, its store or property number, its score and alert status. You can filter by store, status and tag; reviews not tied to a store fall under "Central".
- **Response pages.** Each response opens at its own address (`/feedback/<id>`). The page shows the customer and order record, what the review site shares about the reviewer, an activity log, the scores, and the comment with highlights.
- **Sentence-level sentiment.** Comments are split into clauses and tagged positive, neutral or negative. Plain statements of fact get no tag. Topic words are marked, and you can correct a tag yourself.
- **Respond.** Draft a reply with AI in your brand's voice, or start from a saved template with the customer's name and store filled in. You can also create your own templates.
- **Close the loop.** Raise and close alerts, assign a response to a theme's action plan, add internal notes and comments, and subscribe. Everything you do shows in the list when you go back.
- **Beyond feedback.** Overview dashboards, text analytics by theme, key drivers, journey maps, at-risk accounts, cases, employee experience and survey programs.
- **Three industries.** Switch between clothing retail, hotels and restaurants. Labels, review sites, locations and products all follow.

| | |
|---|---|
| ![A response page with the alert strip, customer and order information](docs/screenshots/response-page.jpg) | ![A comment split into a neutral clause and a negative clause](docs/screenshots/response-comment.jpg) |
| A response opens as its own page | Sentiment by clause, with topics |
| ![The Respond menu with AI, saved templates and a new template](docs/screenshots/respond-menu.jpg) | ![A Google review with what the review site shares about the reviewer](docs/screenshots/review-page.jpg) |
| Respond with AI or a template | What each review site tells you |

## Stack

- Next.js 16 (App Router, Turbopack) and React 19
- TypeScript
- Tailwind CSS v4
- `react-icons`

The data is generated from a fixed seed in `lib/data.ts`, so every visit sees the same responses. What you change during a visit is held in the browser.

## Develop

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm run lint
npm run typecheck
npm test
npm run build
```
