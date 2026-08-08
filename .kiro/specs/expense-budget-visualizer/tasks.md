# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement a single-page expense tracking app using plain HTML5, CSS3, and vanilla JavaScript (ES6+).
The app records transactions, displays a running Indonesian Rupiah total, renders a Chart.js pie chart
by category, and persists all data in `localStorage`. All logic lives in `js/main.js` wrapped in an
IIFE; all styles live in `css/style.css`. Optional features (dark/light theme toggle, sort controls,
budget limit warning) are included as a final phase.

---

## Tasks

- [x] 1. Scaffold project structure and HTML skeleton
  - [x] 1.1 Create `index.html` with semantic structure
    - Write `<!DOCTYPE html>` with `lang` attribute, `<meta charset>`, `<meta name="viewport">`,
      `<title>`, and `<link rel="stylesheet" href="css/style.css">`
    - Add Chart.js CDN `<script>` tag in `<head>` (before `main.js`)
    - Add `<header>` with the app title and a theme-toggle button (`id="theme-toggle"`)
    - Add `<main>` with four `<section>` elements: `id="form-section"`, `id="summary-section"`,
      `id="chart-section"` (containing `<canvas id="spending-chart">`), and `id="list-section"`
    - Add `<footer>` with attribution text and `<script src="js/main.js" defer></script>` at end of `<body>`
    - _Requirements: 5.1, 6.4, 7.1_

  - [x] 1.2 Build the Transaction Form inside `#form-section`
    - Add `<form id="transaction-form">` with labelled inputs for item name (text), amount (number),
      and category (`<select>` with options `Food`, `Transport`, `Fun` — Food selected by default)
    - Add a submit `<button>` with visible label text no longer than 30 characters
    - Add inline error `<span class="field-error">` elements next to each input with `role="alert"`
      and `aria-live="polite"`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 6.6_

  - [x] 1.3 Build the summary and list UI elements
    - In `#summary-section`: add `<p id="total-display">` for the total and an
      `<input id="budget-input">` + `<button id="set-budget-btn">` with an adjacent error span
    - In `#list-section`: add `<select id="sort-select">` with options for default, amount-asc,
      amount-desc, and category-az; add `<ul id="transaction-list">`
    - _Requirements: 3.1, 4.1, 9.1, 10.1_

- [x] 2. Write CSS styles
  - [x] 2.1 Define CSS custom properties and global reset
    - Declare colour tokens, spacing scale, and typography scale as CSS custom properties under `:root`
    - Add `light-theme` defaults on `:root` and a `html.dark-theme` block that overrides colour tokens
    - Write a minimal CSS reset (box-sizing, margin/padding reset)
    - _Requirements: 6.3, 8.2_

  - [x] 2.2 Implement mobile-first layout and responsive breakpoint
    - Write base single-column layout styles for 320 px viewports using CSS Grid or Flexbox
    - Add `@media (min-width: 768px)` block with a multi-column layout for `<main>`
    - Ensure all interactive controls have `min-height: 44px; min-width: 44px` in base (mobile) styles
    - _Requirements: 6.1, 6.2, 6.7_

  - [x] 2.3 Style all components
    - Add scoped CSS sections (delimited by comment headers) for: header, transaction form,
      summary/total display, chart canvas, transaction list, sort controls, budget warning,
      and empty state
    - Apply `max-height: 400px; overflow-y: auto` on `#transaction-list`
    - Style `.field-error` spans as visually distinct inline error text
    - _Requirements: 3.6, 6.5, 6.8_

- [ ] 3. Implement JavaScript — utility functions
  - [x] 3.1 Wrap all code in an IIFE and implement `Formatter.formatRupiah`
    - Open `js/main.js` with `(function () { ... })();` — all subsequent code goes inside this wrapper
    - Write `formatRupiah(amount)` using `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR',
      minimumFractionDigits: 0, maximumFractionDigits: 0 })` with a JSDoc comment
    - _Requirements: 4.2_

  - [x] 3.2 Implement `Validator` — `validateName`, `validateAmount`, `validateCategory`
    - `validateName(value)`: returns `{ valid: true }` for strings with ≥ 1 non-whitespace character
      and length ≤ 100; returns `{ valid: false }` for whitespace-only or strings over 100 characters
    - `validateAmount(value)`: returns `{ valid: true }` for numeric values in range 0.01–999,999,999.99;
      returns `{ valid: false }` for anything outside that range or non-numeric
    - `validateCategory(value)`: returns `{ valid: true }` only for `"Food"`, `"Transport"`, or `"Fun"`
    - Each function returns `{ valid: boolean, error: string | null }`; add JSDoc comments
    - _Requirements: 1.5, 1.6, 1.7, 1.9, 1.11_

  - [x] 3.3 Implement `StorageManager` — `load` and `save`
    - `load()`: reads `localStorage["transactions"]`, parses JSON, validates it is an array;
      on any error deletes the key and returns `[]`
    - `save(transactions)`: serialises array to JSON and writes to `localStorage["transactions"]`;
      wraps in try/catch (logs on `QuotaExceededError` / `SecurityError`)
    - Add JSDoc comments to both functions
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.7, 7.3, 7.5_

- [ ] 4. Implement JavaScript — state, render functions, and form
  - [x] 4.1 Define module-scoped `state` object and `init()` bootstrap
    - Declare `const state = { transactions: [], sortOrder: 'default', budgetLimit: null, theme: 'light' }`
      inside the IIFE
    - Write `init()` that calls `StorageManager.load()`, populates `state.transactions`, calls
      `renderAll(state.transactions)`, and attaches all event listeners
    - Call `init()` on `DOMContentLoaded`
    - _Requirements: 7.1, 7.2, 7.4, 7.5_

  - [x] 4.2 Implement `renderTotal` and `renderList`
    - `renderTotal(transactions)`: sums `amount` fields, formats with `Formatter.formatRupiah`,
      and sets `#total-display` text content
    - `renderList(transactions)`: applies the current sort to a shallow copy of the array; clears
      `#transaction-list`; renders an empty-state `<li>` if empty; otherwise creates one `<li>` per
      transaction showing name (truncated at 50 chars with ellipsis), formatted amount, category,
      and a delete `<button>` with `aria-label`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.7, 4.1, 4.2, 4.3, 4.4, 4.6, 4.8_

  - [x] 4.3 Implement `showFieldError`, `clearFieldErrors`, and `renderAll`
    - `showFieldError(fieldId, msg)`: finds the matching `.field-error` span and sets its text;
      adds an `is-invalid` class to the input
    - `clearFieldErrors()`: clears all `.field-error` span texts and removes `is-invalid` classes
    - `renderAll(transactions)`: calls `renderList`, `renderTotal`, and `renderChart` in sequence
    - _Requirements: 1.8, 1.9, 1.11_

  - [-] 4.4 Implement the form submit and delete event handlers
    - In `init()`, attach a `submit` listener to `#transaction-form`: call `clearFieldErrors()`,
      run all validators, call `showFieldError` for each failing field and return early on failure
    - On all-pass: build a `Transaction` object with `id` via `crypto.randomUUID()` (fallback:
      `Date.now().toString()`), `name`, `amount`, `category`, `createdAt: Date.now()`; push to
      `state.transactions`; call `StorageManager.save`; call `renderAll`; reset the form
    - In `init()`, attach a single delegated `click` listener to `#transaction-list`; if
      `event.target.dataset.deleteId` exists, filter it out of `state.transactions`, save, and re-render
    - _Requirements: 1.4–1.11, 2.1, 2.5, 3.3, 3.5, 3.8, 4.4, 4.5_

- [ ] 5. Implement JavaScript — chart
  - [x] 5.1 Implement `ChartManager.init` and `ChartManager.update`
    - `init(canvasId)`: guard with `if (typeof Chart === 'undefined')` and early return on failure;
      create a `new Chart(ctx, { type: 'pie', ... })` instance and store the reference in a closure variable
    - `update(transactions)`: compute per-category totals; if all totals are zero render a single grey
      `"No Data"` segment with value `1`; otherwise filter zero-total categories and update
      `chart.data.labels`, `chart.data.datasets[0].data`, `chart.data.datasets[0].backgroundColor`
      using `CATEGORY_COLORS`; call `chart.update()`
    - Define `CATEGORY_COLORS = { Food: '#4caf50', Transport: '#2196f3', Fun: '#ff9800', 'No Data': '#bdbdbd' }`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [-] 5.2 Wire `renderChart` and initialise the chart in `init()`
    - Write `renderChart(transactions)` that delegates to `ChartManager.update(transactions)`
    - In `init()`, call `ChartManager.init('spending-chart')` before `renderAll`
    - _Requirements: 5.1, 5.4, 5.5, 5.7_

- [ ] 6. Optional: Dark / Light Mode Toggle
  - [-] 6.1 Implement `StorageManager.loadTheme` / `saveTheme` and apply theme on init
    - Write `loadTheme()` (reads `localStorage["theme"]`) and `saveTheme(theme)` (writes the key)
    - In `init()`, before rendering: read stored theme; fall back to
      `window.matchMedia('(prefers-color-scheme: dark)').matches`; apply `html.dark-theme` or
      `html.light-theme` class; set `state.theme`
    - _Requirements: 8.4, 8.5, 8.6_

  - [~] 6.2 Implement the theme toggle click handler
    - In `init()`, attach a `click` listener to `#theme-toggle`
    - Handler: toggle between `'light'` and `'dark'`; replace the theme class on
      `document.documentElement`; update `state.theme`; call `StorageManager.saveTheme`; update
      `aria-label` on the toggle button
    - _Requirements: 8.1, 8.2, 8.3_

- [ ] 7. Optional: Sort Transactions
  - [-] 7.1 Implement sort logic inside `renderList` and the sort-select handler
    - Ensure `renderList` sorts via a shallow copy (never mutates `state.transactions` or
      `localStorage`) using the strategy: `amount-asc`, `amount-desc`, `category-az` (with
      `createdAt` tie-break), `default` (insertion order by `createdAt`)
    - In `init()`, attach a `change` listener to `#sort-select`; handler sets `state.sortOrder`
      and calls `renderList(state.transactions)`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [ ] 8. Optional: Budget Limit Warning
  - [-] 8.1 Implement `Validator.validateBudget` and `StorageManager.loadBudget` / `saveBudget`
    - `validateBudget(value)`: same numeric range logic as `validateAmount` (0.01–999,999,999.99);
      returns `{ valid: boolean, error: string | null }`; add JSDoc
    - `loadBudget()`: reads `localStorage["budgetLimit"]`, parses to float, runs `validateBudget`;
      on invalid or missing value deletes the key and returns `null`
    - `saveBudget(limit)`: writes `limit.toString()` to `localStorage["budgetLimit"]`
    - In `init()`, after loading transactions, call `StorageManager.loadBudget()` and set
      `state.budgetLimit`
    - _Requirements: 10.1, 10.2, 10.6, 10.7_

  - [~] 8.2 Implement the budget input handler and warning styling in `renderTotal`
    - In `init()`, attach a `click` listener to `#set-budget-btn`; handler: run `validateBudget`
      on `#budget-input` value; on failure call `showFieldError('budget', msg)` and return; on success
      set `state.budgetLimit`, call `StorageManager.saveBudget`, call `renderTotal(state.transactions)`
    - Update `renderTotal` to add/remove a `budget-exceeded` CSS class on `#total-display` based on
      whether the sum exceeds `state.budgetLimit`
    - Add `.budget-exceeded` styling in `css/style.css` (distinct warning colour)
    - _Requirements: 10.2, 10.3, 10.4, 10.5_

- [~] 9. Manually test all features in the browser
  - Open `index.html` directly in a modern browser (Chrome, Firefox, Edge, or Safari)
  - Verify all MVP features: add a transaction, see total update and chart update, delete a
    transaction, refresh the page and confirm data persists, test invalid form inputs show errors
  - Verify optional features: toggle dark/light mode persists after refresh, sort controls reorder
    the list, setting a budget limit triggers the warning colour when total exceeds it

---

## Notes

- All application code lives in three files only: `index.html`, `css/style.css`, `js/main.js`.
- All JavaScript is wrapped in an IIFE to avoid polluting the global scope.
- Testing is manual — open `index.html` in a browser and exercise each feature directly.
- `crypto.randomUUID()` is available in all modern browsers (Chrome 92+, Firefox 95+, Edge 92+,
  Safari 15.4+); the `Date.now().toString()` fallback covers older environments.
- Sort is applied at render time only — `localStorage` always stores the original insertion order.
- Optional features (tasks 6, 7, 8) can be skipped for a faster MVP delivery.

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["2.1", "3.1", "3.2", "3.3"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["2.3", "4.1"] },
    { "id": 5, "tasks": ["4.2", "4.3", "5.1"] },
    { "id": 6, "tasks": ["4.4", "5.2", "6.1", "7.1", "8.1"] },
    { "id": 7, "tasks": ["6.2", "8.2"] },
    { "id": 8, "tasks": ["9"] }
  ]
}
```
