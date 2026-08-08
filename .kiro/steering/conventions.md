# Coding Conventions

## HTML

- Use semantic elements (`<header>`, `<main>`, `<section>`, `<footer>`, `<nav>`, etc.).
- Always include `alt` attributes on images.
- Use lowercase tag names and attribute names.
- Indent with 2 spaces.
- Keep one responsibility per file — `index.html` is the entry point only.

## CSS

- Use a mobile-first approach; write base styles then add `@media` breakpoints upward.
- Use custom properties (`--variable-name`) for colors, spacing, and typography.
- Class names follow kebab-case (e.g. `.card-title`, `.nav-link`).
- Avoid inline styles. Keep all styles in `css/style.css`.
- Group rules by component/section with a comment header.

## JavaScript

- Use `const` by default; use `let` only when reassignment is needed. Never use `var`.
- Use arrow functions for callbacks and short expressions.
- Use `querySelector` / `querySelectorAll` for DOM selection.
- Keep functions small and single-purpose.
- Add JSDoc comments on exported or reusable functions.
- No global variables — wrap logic in functions or modules if needed.
- Prefer `addEventListener` over inline event handlers (`onclick`, etc.).

## General

- Files and folders use lowercase kebab-case names.
- Remove dead code and commented-out blocks before committing.
- Keep lines under 100 characters where practical.
