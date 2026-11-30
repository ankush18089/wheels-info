# Copilot instructions for wheels-info

## Project overview

WheelsInfo is an Angular single-page app for finding and posting nearby vehicle
listings (cars, bikes, scooters). It uses the browser's geolocation API to find
the user's location, filters sample/user-posted ads by distance and type, and
lets a user post a new ad (stored in `localStorage`). There is currently a
single root component (`App`) that holds all of this logic — there is no
backend; everything runs client-side.

## Tech stack

- Angular 22 with standalone components (no `NgModule`s) and signals
  (`signal`, `computed`) for state — do not introduce `NgModule`s or
  RxJS-based state where a signal fits.
- TypeScript (strict mode via `tsconfig.json`).
- Vitest as the unit test runner, driven through the Angular CLI's
  `@angular/build:unit-test` builder.
- Bootstrap 5 for base styling, plus component-level CSS.
- Prettier for formatting (see `.prettierrc`): single quotes, 100 char print
  width, and the `angular` parser for `*.html` templates.

## Project structure

- `src/app/` — application source. `app.ts` is the root component (selector
  `app-root`), `app.html`/`app.css` its template and styles, `app.config.ts`
  wires up providers (router, global error listeners), `app.routes.ts` defines
  routes.
- `src/main.ts` — bootstraps the app.
- `public/` — static assets copied as-is into the build.

## Conventions

- Prefer standalone components with an explicit `imports` array over modules.
- Model component state with `signal()` and derive values with `computed()`
  rather than plain class fields or manual change detection.
- Keep formatting consistent with Prettier/`.editorconfig`: 2-space indent,
  single quotes in TypeScript, semicolons, trailing whitespace trimmed.
- Co-locate unit tests next to the code under test as `*.spec.ts` files, using
  Angular's `TestBed` and Vitest's `describe`/`it`/`expect` API (see
  `src/app/app.spec.ts` for the existing pattern).

## Common commands

- `npm start` — run the dev server (`ng serve`) at `http://localhost:4200/`.
- `npm run build` — production build to `dist/`.
- `npm run watch` — development build in watch mode.
- `npm test` — run the Vitest unit tests via `ng test`.

Run `npm test` after making changes to application code to catch regressions.
