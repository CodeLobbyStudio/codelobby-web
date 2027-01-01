# CodeLobby Web

Browser application of **CodeLobby**: live programming sessions in Java for university labs, school classes and coding contests. It runs at [codelobby.dev](https://codelobby.dev) (the interface is in Polish).

One person opens a lobby and shares a code or a link. Everyone solves the same tasks in the browser, and CodeLobby compiles the code, runs the tests, grades the solutions and ranks them by speed.

## What is inside

- **Lobbies.** A wizard for a lobby and its tasks (description, files, visible and hidden tests, reference solutions), joining with a code or a link, a waiting room, a live session, results with grades and a speed ranking.
- **A Java editor in the browser.** A multi-file workspace built on Monaco, with its own Java engine: a parser, type inference, error highlighting and code completion that run in the browser. See [`src/features/workspace/java`](src/features/workspace/java).
- **Accounts.** Sign-in with Google, GitHub or an e-mail code, profile and account pages.
- **The public site.** Home page, guides on [how speed is measured](https://codelobby.dev/jak-mierzymy-szybkosc) and [why the ranking is fair](https://codelobby.dev/dowod-uczciwosci), terms and privacy policy.
- **Phones and tablets.** Every screen, the editor included, has a layout for small screens.

All users have the same kind of account. **Host** and **participant** are roles in one lobby.

## Built with

React 19, TypeScript (strict), Vite, React Router, Monaco Editor, Vitest with Testing Library, ESLint and Prettier. Versions are pinned in `package.json` and `package-lock.json`.

## Local development

You need **Node.js 24** (see `.nvmrc`) and npm.

```sh
npm ci
cp .env.example .env
npm run dev
```

On Windows PowerShell use `Copy-Item .env.example .env`. Then open <http://localhost:5173>.

The public pages render on their own. Signing in, lobbies, Run and grading need the other services:

| Service  | Repository                                                                | Needed for                    |
| -------- | ------------------------------------------------------------------------- | ----------------------------- |
| Database | [codelobby-infra](https://github.com/CodeLobbyStudio/codelobby-infra)     | everything behind the sign-in |
| Backend  | [codelobby-backend](https://github.com/CodeLobbyStudio/codelobby-backend) | accounts, lobbies, tasks      |
| Runner   | [codelobby-runner](https://github.com/CodeLobbyStudio/codelobby-runner)   | Run, grading, speed ranking   |

During `npm run dev` Vite forwards `/api/*` to `API_PROXY_TARGET` (default `http://localhost:8080`).

## Commands

| Command                | Purpose                                      |
| ---------------------- | -------------------------------------------- |
| `npm run dev`          | Local development with hot reload            |
| `npm run build`        | Type-check everything, then build to `dist/` |
| `npm run preview`      | Serve the production build locally           |
| `npm run lint`         | ESLint; warnings fail the check              |
| `npm run format`       | Format source and documentation              |
| `npm run format:check` | Check formatting without changing files      |
| `npm test`             | Run all tests once                           |
| `npm run test:watch`   | Run tests in watch mode                      |

Run build, lint, format check and tests before opening a pull request. The same four checks run in GitHub Actions on every pull request and on every push to `main`.

## Structure

| Path                          | What is there                                                     |
| ----------------------------- | ----------------------------------------------------------------- |
| `src/app`                     | Shell, routing, page transitions, home page, guides, profile      |
| `src/features/auth`           | Sign-in, registration and account screens                         |
| `src/features/lobby`          | Lobbies, the wizard, tasks, results and rankings                  |
| `src/features/workspace`      | The editor and the workspace window                               |
| `src/features/workspace/java` | The Java engine: lexer, parser, types, diagnostics, completion    |
| `src/shared`                  | API client and shared components                                  |
| `tests`                       | Tests (Vitest, Testing Library)                                   |
| `tools`                       | Developer tools that check the editor against IntelliJ IDEA       |
| `scripts`                     | Build-time helpers, for example readable pages for search engines |

## Configuration

`VITE_API_BASE_URL` is public browser configuration and defaults to `/api`. Every `VITE_*` variable ends up in the client bundle, so never put passwords, keys or secrets there.

For production, serve `dist/` with a fallback to `index.html` for browser routes and proxy `/api` to the backend before that fallback. The deployment used for codelobby.dev is in [codelobby-infra](https://github.com/CodeLobbyStudio/codelobby-infra).

## Contributing

Branch names, pull requests and review are described in the shared [contribution guide](https://github.com/CodeLobbyStudio/.github/blob/main/CONTRIBUTING.md).

## Copyright

Copyright © 2026 the CodeLobby authors. All rights reserved. The Java engine in `src/features/workspace/java` is © 2026 Jędrzej Stefanowski. The repository is public for reading and review; no licence to copy or reuse the code is granted. See [LICENSE](LICENSE).
