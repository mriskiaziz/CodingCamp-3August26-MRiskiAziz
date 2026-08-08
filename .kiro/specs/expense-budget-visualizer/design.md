# Design Document — Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a single-page web application (SPA) built entirely with plain HTML5,
CSS3, and vanilla JavaScript (ES6+). It runs entirely in the browser — no server, no build step, no
package manager. Users record spending transactions, see a running Rupiah total, and explore category
breakdown via a Chart.js pie chart. All data is persisted through the browser's `localStorage` API.

### Key Design Principles

- **Zero dependencies at build time** — Chart.js is the only external library, loaded from a CDN `<script>`
  tag at runtime.
- **Single-file modules** — all application logic lives in `js/main.js`; all styles live in
  `css/style.css`.
- **Mobile-first** — base styles target 320 px viewports; a single breakpoint at 768 px adds the
  multi-column desktop layout.
- **Reactive state loop** — a central in-memory array (`state.transactions`) is the single source of
  truth; every UI element (list, total, chart) is re-rendered from this array on each state change.
- **Accessible by default** — semantic HTML, associated `<label>` elements, `aria-label` on delete
  controls, and WCAG 2.1 AA colour contrast throughout.

---

## Architecture

### High-Level Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                          index.html                             │
│  <head>  Chart.js CDN script                                    │
│  <body>  Semantic HTML skeleton (header, main, footer)          │
│          <script src="js/main.js" defer>                        │
└─────────────────────────────┬───────────────────────────────────┘
                              │ DOMContentLoaded
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                          js/main.js                             │
│                                                                 │
│  ┌──────────────┐   ┌──────────────┐   ┌────────────────────┐  │
│  │ StorageManager│   │  Validator   │   │    Formatter       │  │
│  │ load()       │   │ validateForm()│   │  formatRupiah()    │  │
│  │ save()       │   │              │   │                    │  │
│  └──────┬───────┘   └──────────────┘   └────────────────────┘  │
│         │                                                       │
│         ▼                                                       │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                   State (module-scoped)                  │   │
│  │   { transactions: Transaction[], sortOrder, budgetLimit }│   │
│  └──────────────────────────┬───────────────────────────────┘   │
│                             │                                   │
│         ┌───────────────────┼──────────────────┐               │
│         ▼                   ▼                  ▼               │
│  ┌─────────────┐   ┌──────────────┐   ┌─────────────────┐      │
│  │renderList() │   │renderTotal() │   │ renderChart()   │      │
│  └─────────────┘   └──────────────┘   └─────────────────┘      │
└─────────────────────────────────────────────────────────────────┘
```

### State Update Cycle

Every user action (add transaction, delete transaction, change sort, set budget limit, toggle theme)
follows the same pattern:

1. **Validate** input (if applicable).
2. **Mutate** `state` (push/splice transaction, update sort, etc.).
3. **Persist** updated state to `localStorage` via `StorageManager.save()`.
4. **Re-render** all affected UI components from `state`.

This unidirectional flow means there is no stale UI — every render reads directly from `state`.

---

## Components and Interfaces

### File Structure

```
/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── main.js
└── assets/          (empty at MVP; reserved for icons/fonts)
```

### index.html — Semantic Skeleton

```
<html>
  <head>
    <!-- meta, title, charset, viewport -->
    <!-- Chart.js CDN -->
    <!-- <link rel="stylesheet" href="css/style.css"> -->
  </head>
  <body>
    <header>          <!-- App title + theme toggle -->
    <main>
      <section id="form-section">     <!-- Transaction_Form -->
      <section id="summary-section">  <!-- Total_Display + budget input -->
      <section id="chart-section">    <!-- <canvas id="spending-chart"> -->
      <section id="list-section">     <!-- sort controls + Transaction_List -->
    </main>
    <footer>          <!-- attribution / version -->
    <script src="js/main.js" defer></script>
  </body>
</html>
```

### js/main.js — Module Namespaces

All logic is wrapped in an IIFE (Immediately Invoked Function Expression) to avoid polluting the global
scope. Internal sub-objects act as logical namespaces:

#### `StorageManager`

| Function | Signature | Responsibility |
|---|---|---|
| `load` | `() => Transaction[]` | Reads `"transactions"` key, parses JSON, returns array (or `[]` on error). |
| `save` | `(transactions: Transaction[]) => void` | Serialises array to JSON, writes to `localStorage["transactions"]`. |
| `loadTheme` | `() => string \| null` | Reads `"theme"` key. |
| `saveTheme` | `(theme: string) => void` | Writes `"theme"` key. |
| `loadBudget` | `() => number \| null` | Reads and parses `"budgetLimit"` key. |
| `saveBudget` | `(limit: number) => void` | Writes `"budgetLimit"` as a string. |

#### `Validator`

| Function | Signature | Responsibility |
|---|---|---|
| `validateName` | `(value: string) => ValidationResult` | Checks non-whitespace + ≤100 chars. |
| `validateAmount` | `(value: string) => ValidationResult` | Checks numeric, 0.01–999,999,999.99. |
| `validateCategory` | `(value: string) => ValidationResult` | Checks one of `Food`, `Transport`, `Fun`. |
| `validateBudget` | `(value: string) => ValidationResult` | Checks numeric, 0.01–999,999,999.99. |

`ValidationResult` is a plain object: `{ valid: boolean, error: string | null }`.

#### `Formatter`

| Function | Signature | Responsibility |
|---|---|---|
| `formatRupiah` | `(amount: number) => string` | Uses `Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", ... })`. |

#### `ChartManager`

| Function | Signature | Responsibility |
|---|---|---|
| `init` | `(canvasId: string) => void` | Creates the Chart.js `Pie` instance; stores reference. |
| `update` | `(transactions: Transaction[]) => void` | Recomputes category totals; calls `chart.data` update + `chart.update()`. |

#### Render Functions

| Function | Responsibility |
|---|---|
| `renderList(transactions)` | Clears and rebuilds `#transaction-list` DOM from the array. |
| `renderTotal(transactions)` | Recomputes sum; updates `#total-display` text content. |
| `renderChart(transactions)` | Delegates to `ChartManager.update()`. |
| `renderAll(transactions)` | Calls `renderList`, `renderTotal`, `renderChart` together. |
| `showFieldError(fieldId, msg)` | Inserts/replaces an error `<span>` adjacent to a form field. |
| `clearFieldErrors()` | Removes all `.field-error` elements from the form. |

#### Event Handlers (attached in `init()`)

| Event | Target | Action |
|---|---|---|
| `submit` | `#transaction-form` | Validate → add transaction → save → renderAll |
| `click` | `#transaction-list` (delegated) | If target has `data-delete-id` → delete → save → renderAll |
| `click` | `#theme-toggle` | Toggle theme class on `<html>` → saveTheme |
| `change` | `#sort-select` | Update `state.sortOrder` → renderList |
| `click` | `#set-budget-btn` | Validate budget → save → check warning → renderTotal |

### css/style.css — Architecture

Sections are delimited by comment headers in this order:

```
/* === Custom Properties === */
/* === Reset & Base === */
/* === Typography === */
/* === Layout === */
/* === Header === */
/* === Transaction Form === */
/* === Summary / Total Display === */
/* === Chart === */
/* === Transaction List === */
/* === Sort Controls === */
/* === Budget Warning === */
/* === Empty State === */
/* === Theme: Dark === */
/* === Responsive (min-width: 768px) === */
```

---

## Data Models

### Transaction Object

```js
/**
 * @typedef {Object} Transaction
 * @property {string} id         - Unique identifier (crypto.randomUUID() or Date.now() fallback)
 * @property {string} name       - Item name, 1–100 non-whitespace characters
 * @property {number} amount     - Positive number, 0.01–999,999,999.99
 * @property {string} category   - One of "Food" | "Transport" | "Fun"
 * @property {number} createdAt  - Unix timestamp (ms) used for insertion-order sorting
 */
```

### State Object (module-scoped)

```js
/**
 * @typedef {Object} AppState
 * @property {Transaction[]} transactions - In-memory source of truth
 * @property {string}        sortOrder    - "default" | "amount-asc" | "amount-desc" | "category-az"
 * @property {number|null}   budgetLimit  - User-defined numeric limit, or null if unset
 * @property {string}        theme        - "light" | "dark"
 */
const state = {
  transactions: [],
  sortOrder: 'default',
  budgetLimit: null,
  theme: 'light',
};
```

### LocalStorage Keys

| Key | Value type | Description |
|---|---|---|
| `"transactions"` | JSON string (`Transaction[]`) | Full transaction array, serialised on every change |
| `"theme"` | `"light"` \| `"dark"` | Persisted theme preference |
| `"budgetLimit"` | Numeric string | Budget limit; absent if not set |

### Sorting Strategy

Sort is applied at render time only — `localStorage` always holds the original insertion order
(`createdAt` ascending). `renderList` applies a sort before building DOM nodes:

```js
const sorted = [...transactions].sort((a, b) => {
  if (sortOrder === 'amount-asc')  return a.amount - b.amount;
  if (sortOrder === 'amount-desc') return b.amount - a.amount;
  if (sortOrder === 'category-az') return a.category.localeCompare(b.category)
                                       || a.createdAt - b.createdAt; // tie-break
  return a.createdAt - b.createdAt; // default insertion order
});
```

### Chart.js Integration

Chart.js is loaded synchronously from CDN before `main.js`. The `<canvas>` element has
`id="spending-chart"`. `ChartManager.init()` runs once during app initialisation; subsequent updates
call `chart.update()` in-place rather than destroying and recreating the chart instance.

Category colour mapping (fixed):

```js
const CATEGORY_COLORS = {
  Food:      '#4caf50',
  Transport: '#2196f3',
  Fun:       '#ff9800',
  'No Data': '#bdbdbd',
};
```

Empty-state handling: when `transactions` is empty, `ChartManager.update()` renders one grey segment
labelled `"No Data"` with a value of `1` (so the chart is visible), and no legend tooltip amounts.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a
system — essentially, a formal statement about what the system should do. Properties serve as the bridge
between human-readable specifications and machine-verifiable correctness guarantees.*

---

### Property 1: Name validation rejects whitespace-only and over-length strings

*For any* string composed entirely of whitespace characters, `Validator.validateName` SHALL return
`{ valid: false }`. Conversely, *for any* string containing at least one non-whitespace character
and whose length is ≤ 100 characters, `Validator.validateName` SHALL return `{ valid: true }`. *For
any* string whose length exceeds 100 characters, `Validator.validateName` SHALL return `{ valid: false }`.

**Validates: Requirements 1.5, 1.11**

---

### Property 2: Amount validation enforces numeric range

*For any* numeric value in the range 0.01 to 999,999,999.99 (inclusive), `Validator.validateAmount`
SHALL return `{ valid: true }`. *For any* value outside this range (zero, negative, above the maximum)
or any non-numeric string, `Validator.validateAmount` SHALL return `{ valid: false }`.

**Validates: Requirements 1.6, 1.9**

---

### Property 3: Category validation allows only the three defined values

*For any* string value, `Validator.validateCategory` SHALL return `{ valid: true }` if and only if the
value is exactly one of `"Food"`, `"Transport"`, or `"Fun"`. All other strings SHALL produce
`{ valid: false }`.

**Validates: Requirements 1.7**

---

### Property 4: Transaction serialisation round-trip

*For any* array of valid `Transaction` objects, serialising it to JSON via `StorageManager.save` and
then deserialising it via `StorageManager.load` SHALL produce an array of objects that are
structurally identical to the original — same length, same field values (`id`, `name`, `amount`,
`category`, `createdAt`) for every element, in the same order.

**Validates: Requirements 2.1, 2.5, 2.7**

---

### Property 5: Transaction list length reflects the in-memory array

*For any* state of the in-memory `transactions` array, after `renderList` executes the number of
transaction-entry elements rendered inside `#transaction-list` SHALL equal the length of the
`transactions` array.

**Validates: Requirements 3.1, 3.4**

---

### Property 6: Delete removes exactly one transaction

*For any* `transactions` array containing at least one entry, when the delete action is triggered for
a transaction with a given `id`, the resulting array SHALL have a length of `original.length - 1` and
SHALL contain no element whose `id` matches the deleted id.

**Validates: Requirements 3.5**

---

### Property 7: Rupiah formatter output is structurally correct

*For any* non-negative finite number, `Formatter.formatRupiah` SHALL return a string that begins with
`"Rp"` (or the `IDR` currency symbol produced by `Intl.NumberFormat("id-ID", { style: "currency",
currency: "IDR" })`) and whose numeric portion uses dot-separated thousands grouping consistent with
the `id-ID` locale.

**Validates: Requirements 4.2**

---

### Property 8: Category totals computation is correct and complete

*For any* array of `Transaction` objects, the function that computes per-category totals SHALL return
an object where each category's value equals the precise sum of `amount` fields of all transactions
whose `category` matches that key, and the sum of all category values equals the sum of all
transaction amounts.

**Validates: Requirements 5.2**

---

### Property 9: Sorting is correct and stable by insertion order on ties

*For any* `transactions` array and any valid `sortOrder` value, after sorting:
- If `sortOrder` is `"amount-asc"`, each element's `amount` SHALL be ≤ the next element's `amount`.
- If `sortOrder` is `"amount-desc"`, each element's `amount` SHALL be ≥ the next element's `amount`.
- If `sortOrder` is `"category-az"`, each element's `category` SHALL be ≤ the next element's
  `category` in lexicographic order.
- *For any* two adjacent transactions that are equal on the active sort key, their relative order
  SHALL match their original `createdAt` insertion order (stable tie-breaking).
- The sort SHALL NOT modify the underlying `transactions` array or the data in `localStorage`.

**Validates: Requirements 9.2, 9.3**

---

### Property 10: Budget warning state matches total-vs-limit comparison

*For any* numeric `budgetLimit` and any `transactions` array, the warning-highlight class on the
`Total_Display` SHALL be present if and only if the sum of all transaction amounts is strictly greater
than `budgetLimit`. When no `budgetLimit` is set (`null`), the warning class SHALL never be applied
regardless of the transaction total.

**Validates: Requirements 10.3, 10.4, 10.5**

---

### Property 11: Theme toggle is a round-trip

*For any* initial theme state (`"light"` or `"dark"`), toggling the theme control twice SHALL result
in the `<html>` element having the same single theme class as before the first toggle, and
`localStorage["theme"]` SHALL reflect that class value.

**Validates: Requirements 8.2, 8.3**

---

## Error Handling

### Input Validation Errors

All validation errors are surfaced inline — no modal dialogs, no page-level banners for form errors.

| Error condition | Handler | UI output |
|---|---|---|
| Item name empty or whitespace-only | `Validator.validateName` returns invalid | `<span class="field-error">` adjacent to name input |
| Item name > 100 characters | Same | Error span with character count hint |
| Amount empty, zero, negative, or > 999,999,999.99 | `Validator.validateAmount` returns invalid | Error span adjacent to amount input |
| Amount non-numeric | Same | Error span adjacent to amount input |
| Category not in allowed set | `Validator.validateCategory` returns invalid | Error span adjacent to category select |
| Budget limit invalid | `Validator.validateBudget` returns invalid | Error span adjacent to budget input |

Error spans are cleared (`clearFieldErrors()`) at the start of every submit handler invocation, so
stale errors never accumulate. Each span has `role="alert"` for screen-reader announcement.

### LocalStorage Errors

| Error condition | Handler | Fallback |
|---|---|---|
| `localStorage` throws `SecurityError` or `QuotaExceededError` | Try/catch in `StorageManager.save` | Log to console; in-memory state is still valid |
| `localStorage["transactions"]` is not valid JSON | `try { JSON.parse(...) } catch` in `StorageManager.load` | Deletes the key; returns `[]` |
| Parsed value is not an array | Type guard in `StorageManager.load` | Deletes the key; returns `[]` |
| `localStorage["budgetLimit"]` is non-numeric or out of range | `Validator.validateBudget` on load | Deletes the key; sets `state.budgetLimit = null` |

### Chart.js Errors

| Error condition | Handler |
|---|---|
| `Chart` global not available (CDN fail) | Guard in `ChartManager.init`: `if (typeof Chart === 'undefined') { console.error(...); return; }` |
| All transactions deleted (empty state) | `ChartManager.update` renders single grey `"No Data"` segment |

### Initialisation Sequence Errors

The `init()` function is wrapped in a `try/catch`. If any unrecoverable error occurs during startup,
the app renders each section in its empty/error state and logs the error rather than crashing silently.

---

## Testing Strategy

All testing is done manually in a modern browser. No automated test infrastructure is required.

### Manual Test Checklist

Open `index.html` directly in Chrome, Firefox, Edge, or Safari and verify the following:

**Transaction Form**
- Submitting with all fields empty shows error messages for each field
- Submitting with a zero or negative amount shows an error message
- Submitting with valid data adds the transaction to the list and resets the form
- Item name and amount are displayed correctly in the transaction list

**Transaction List**
- Each transaction shows item name, formatted amount in Rupiah, and category
- Clicking delete removes the transaction from the list and updates the total and chart
- When the list is long, it scrolls without expanding the page layout
- Deleting the last transaction shows an empty-state message

**Total Spending**
- Total is displayed prominently at the top and formatted in Indonesian Rupiah (e.g. Rp 50.000)
- Total updates immediately when a transaction is added or deleted
- Total shows Rp 0 when the list is empty

**Chart**
- Pie chart shows the correct spending distribution by category
- Chart updates when transactions are added or deleted
- Chart shows a "No Data" state when there are no transactions

**LocalStorage**
- After adding transactions, refreshing the page restores all transactions, the total, and the chart
- After deleting a transaction, refreshing the page confirms the deletion persisted

**Dark / Light Mode Toggle (Optional)**
- Clicking the toggle switches between dark and light themes
- After toggling, refreshing the page applies the saved theme preference
- If no preference is saved, the default theme matches the OS setting

**Sort Transactions (Optional)**
- Selecting "Amount (Low to High)" reorders the list by amount ascending
- Selecting "Amount (High to Low)" reorders the list by amount descending
- Selecting "Category A-Z" groups the list alphabetically by category
- Selecting "Default" restores the original entry order
- Adding or deleting while sorted keeps the list in the selected order

**Budget Limit Warning (Optional)**
- Setting a budget limit saves it and immediately checks against the current total
- When total exceeds the limit, the total display shows a visual warning colour
- When transactions are deleted and total drops below the limit, the warning is removed
