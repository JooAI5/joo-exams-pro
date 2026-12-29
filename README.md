# JOO EXAMS PRO

Arabic exam builder for teachers. A teacher writes a test (multiple choice, true/false, essay), saves a WhatsApp number, and gets one share link. A student opens the link with no account, answers, sees a score, and taps one button to send the answers and the score to the teacher on WhatsApp.

The whole test lives inside the link, so there is no server and no database.

- Live site: https://jooai5.github.io/joo-exams-pro/
- Student link shape: https://jooai5.github.io/joo-exams-pro/?t=<payload>

## Layout

- index.html, assets/, icon-*.png, manifest.webmanifest: the built site, served by GitHub Pages
- source/: the app source (React + esbuild). Run node build.mjs to rebuild dist/; the built files are what sit at the repo root.
