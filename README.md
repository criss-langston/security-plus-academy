# Security+ Academy

Security+ Academy is a beginner-friendly, browser-based study application for the CompTIA Security+ SY0-701 exam. It starts with everyday examples and builds toward objective-based practice.

## What is included

- A responsive, dark navy dashboard with course-wide and Domain 1 progress, a next lesson recommendation, domain summaries, and saved learning activity.
- A course map for all five SY0-701 domains and their exam objectives.
- A fully developed Domain 1 learning path with plain-language explanations, practical examples, key terms, inline knowledge checks, three practice levels, a review, and an assessment.
- Lesson completion, practice results, and personal notes saved in the browser with `localStorage`.
- No server-side application or build step is required.

**Course status:** Domain 1 contains the first complete learning experience. Domains 2–5 currently provide their objective-level course maps; their full lesson content is planned for later development.

## Technologies

- HTML for page structure and accessible controls.
- CSS for the responsive layout and visual design.
- JavaScript for navigation, lessons, quizzes, and progress tracking.
- Browser `localStorage` for saving progress on the learner’s device.

## Progress calculation

The dashboard course-wide percentage counts completed Domain 1 lessons against the exam objectives mapped across all five domains. Domain 1 has its own lesson completion percentage. Domains 2–5 remain objective maps and are not counted as completed lessons. The activity panel shows saved study dates and quiz results only.

## Run locally

The simplest option is to open `index.html` in a modern browser. To use a local web server instead:

1. Open a terminal in this folder.
2. Run `python -m http.server 8000`.
3. Visit <http://localhost:8000> in your browser.
4. Press **Ctrl+C** in the terminal to stop the server.

## GitHub Pages

The site is a static website. Its page, stylesheet, and JavaScript files are referenced with relative paths, so the site can be served from the repository root by GitHub Pages without a build process.

## Saved data and privacy

Lesson progress, quiz results, inline check results, and notes are stored in the browser that is being used. They do not automatically sync to another browser or device. Clearing that browser’s site data can remove them. Do not enter passwords or other secrets into study notes.

## Exam and trademark note

Security+ Academy is an independent study project and is not affiliated with or endorsed by CompTIA. CompTIA and Security+ are trademarks of CompTIA, Inc. Exam objectives can change; learners should compare study materials with the current official SY0-701 objectives.
