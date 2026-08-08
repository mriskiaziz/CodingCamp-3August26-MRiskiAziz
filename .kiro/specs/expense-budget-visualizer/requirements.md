# Requirements Document

## Introduction

The **Expense & Budget Visualizer** is a client-side web application that lets users record personal spending
transactions, view a running total formatted in Indonesian Rupiah, and explore their spending distribution
through an interactive pie chart.

The application is built with plain HTML5, CSS3, and vanilla JavaScript (ES6+). All data is persisted in the
browser's LocalStorage — no backend server or build tooling is required. The UI is mobile-first, accessible,
and designed to load and respond instantly.

The specification covers seven MVP requirement groups and three optional enhancements. Every acceptance
criterion is written in EARS notation so that each condition is unambiguous and independently testable.

---

## Glossary

- **App**: The Expense & Budget Visualizer single-page web application.
- **Transaction**: A single spending record composed of an item name, a positive numeric amount, and a
  category.
- **Transaction_Form**: The HTML form used to capture item name, amount, and category inputs.
- **Transaction_List**: The rendered list of all saved transactions displayed in the UI.
- **Category**: One of three fixed spending labels — `Food`, `Transport`, or `Fun`.
- **Total_Display**: The UI element that shows the sum of all transaction amounts formatted as Indonesian
  Rupiah.
- **Chart**: The pie chart rendered via Chart.js (loaded from CDN) showing spending distribution by category.
- **LocalStorage**: The browser's `window.localStorage` API used as the sole persistence layer.
- **Storage_Manager**: The JavaScript module responsible for reading and writing transactions to LocalStorage.
- **Validator**: The JavaScript logic responsible for validating Transaction_Form input values.
- **Formatter**: The utility function that converts a numeric value to an Indonesian Rupiah string.
- **Budget_Limit**: A user-defined numeric threshold used to trigger a spending-exceeded visual warning
  (optional feature).

---

## Requirements

---

### Requirement 1: Transaction Form — Input Capture

**User Story:** As a user, I want to fill in a form with an item name, amount, and category, so that I can
record a new spending transaction.

#### Acceptance Criteria

1. THE App SHALL render a Transaction_Form containing an item-name text input, an amount number input,
   and a category `<select>` element with options `Food`, `Transport`, and `Fun`.
2. THE Transaction_Form SHALL include a submit button with visible label text no longer than 30 characters
   that the user can activate to submit the form.
3. THE App SHALL associate each input field with a visible `<label>` element using matching `for` and `id`
   attributes so that the form is accessible to screen readers.
4. WHEN the Transaction_Form is first rendered, THE App SHALL display the item-name input as empty, the
   amount input as empty, and the category select defaulting to `Food`.
5. WHEN the user activates the submit button, THE Validator SHALL check that the item-name input contains at
   least one non-whitespace character and no more than 100 characters.
6. WHEN the user activates the submit button, THE Validator SHALL check that the amount input contains a
   numeric value greater than 0.00 and no greater than 999,999,999.99.
7. WHEN the user activates the submit button, THE Validator SHALL check that a category value of `Food`,
   `Transport`, or `Fun` is selected.
8. IF the Validator detects that any required field is empty or invalid, THEN THE App SHALL display an inline
   error message adjacent to the failing field indicating which field failed and why, without submitting the
   transaction or clearing any field values.
9. IF the Validator detects that the amount value is not a number in the range 0.01 to 999,999,999.99, THEN
   THE App SHALL display an inline error message adjacent to the amount field indicating that the amount must
   be a positive number up to 999,999,999.99.
10. WHEN a transaction passes all validation checks, THE Transaction_Form SHALL be reset to its initial
    empty state with the category select returning to `Food` after the transaction is saved.
11. IF the Validator detects that the item-name input exceeds 100 characters, THEN THE App SHALL display an
    inline error message adjacent to the item-name field indicating that the name must be 100 characters or
    fewer, without submitting the transaction.

---

### Requirement 2: Transaction Persistence — LocalStorage

**User Story:** As a user, I want my transactions to be saved in the browser, so that my spending history is
not lost when I close or refresh the page.

#### Acceptance Criteria

1. WHEN a transaction passes all validation checks, THE Storage_Manager SHALL serialize the current
   transaction list (including the new transaction) as a JSON string and write it to LocalStorage under the
   fixed key `"transactions"`.
2. WHEN the App initialises on page load, THE Storage_Manager SHALL read the transaction data from
   LocalStorage using the key `"transactions"` and parse it into the in-memory transaction array before any
   UI is rendered.
3. IF no transaction data exists in LocalStorage on page load, THEN THE Storage_Manager SHALL initialise
   the in-memory transaction array as an empty array.
4. WHEN a transaction is deleted, THE Storage_Manager SHALL serialize the updated transaction list and
   overwrite the existing LocalStorage entry at key `"transactions"`.
5. THE Storage_Manager SHALL store each transaction as an object with at least the fields: `id` (unique
   non-empty string), `name` (non-empty string, max 100 characters), `amount` (positive number in range
   0.01 to 999,999,999.99), and `category` (string, max 50 characters).
6. IF the value at key `"transactions"` in LocalStorage is malformed, not valid JSON, or not a JSON array,
   THEN THE Storage_Manager SHALL discard the invalid value, remove it from LocalStorage, and initialise
   the in-memory transaction array as an empty array.
7. FOR ALL transaction arrays written to LocalStorage, parsing the stored JSON string SHALL produce an array
   of objects structurally identical to the in-memory array (round-trip property).

---

### Requirement 3: Transaction List — Display and Deletion

**User Story:** As a user, I want to see all my recorded transactions in a list and be able to delete any
entry, so that I can review and correct my spending history.

#### Acceptance Criteria

1. THE App SHALL render the Transaction_List as a visible section of the page that displays every
   transaction currently held in the in-memory transaction array.
2. WHEN a transaction is displayed in the Transaction_List, THE App SHALL show the item name (truncated at
   50 characters with an ellipsis if longer), the amount formatted as Indonesian Rupiah (Rp prefix with
   dot-separated thousands), and the category for that transaction.
3. THE App SHALL render a delete control (button or icon) for each transaction entry in the
   Transaction_List, and each delete control SHALL have an `aria-label` attribute that identifies the
   transaction it will delete.
4. WHEN a transaction is added, THE App SHALL re-render the Transaction_List to include the new transaction
   entry without requiring a page reload.
5. WHEN the user activates the delete control for a transaction, THE App SHALL remove that transaction from
   the in-memory transaction array, update LocalStorage, re-render the Transaction_List, update the
   Total_Display, and update the Chart — all without requiring a page reload.
6. WHILE the Transaction_List contains enough entries that its content height exceeds 400 px, THE App SHALL
   constrain the Transaction_List to a maximum height of 400 px with vertical scrolling enabled, without
   expanding the surrounding layout.
7. IF the in-memory transaction array is empty, THEN THE App SHALL display an informational message inside
   the Transaction_List area indicating that no transactions have been recorded yet.
8. WHEN the user activates the delete control for the last remaining transaction, THE App SHALL remove it
   from the in-memory array, update LocalStorage, and display the empty-state message defined in criterion 7.

---

### Requirement 4: Total Spending Display

**User Story:** As a user, I want to see the total of all my transactions prominently displayed, so that I
can quickly understand how much I have spent in total.

#### Acceptance Criteria

1. THE App SHALL render the Total_Display in a prominent position near the top of the main content area,
   appearing before the Transaction_List in the DOM order.
2. THE Formatter SHALL format any numeric amount as Indonesian Rupiah using the `id-ID` locale and the
   `IDR` currency code (e.g. `Rp 50.000`).
3. WHEN the App initialises, THE Total_Display SHALL show the sum of all transactions loaded from
   LocalStorage, formatted by the Formatter.
4. WHEN a transaction is added, THE Total_Display SHALL update to reflect the new sum within 100
   milliseconds of the add operation completing.
5. WHEN a transaction is deleted, THE Total_Display SHALL update to reflect the reduced sum within 100
   milliseconds of the delete operation completing.
6. IF the in-memory transaction array is empty, THEN THE Total_Display SHALL show `Rp 0` (or the locale
   equivalent).
7. IF LocalStorage is unavailable or returns malformed data on initialisation, THEN THE Total_Display SHALL
   show `Rp 0` and treat the transaction array as empty.
8. THE Total_Display SHALL calculate its value from the current in-memory transaction array, not from a
   separately maintained counter variable.

---

### Requirement 5: Spending Distribution Chart

**User Story:** As a user, I want to see a pie chart of my spending broken down by category, so that I can
understand where my money is going at a glance.

#### Acceptance Criteria

1. THE App SHALL load Chart.js from a CDN `<script>` tag declared in `index.html` and render the Chart
   inside a `<canvas>` element that has a unique `id` attribute.
2. THE Chart SHALL display a pie chart with one segment per category (`Food`, `Transport`, `Fun`) whose
   angular size is proportional to the total amount spent in that category relative to the overall total;
   categories whose total is zero SHALL be omitted from the rendered segments.
3. THE Chart SHALL display the category name as a label for each visible segment whose total is greater
   than zero.
4. WHEN a transaction is added, THE Chart SHALL update automatically to reflect the new category totals
   within 300 milliseconds without requiring a page reload.
5. WHEN a transaction is deleted, THE Chart SHALL update automatically to reflect the revised category
   totals within 300 milliseconds without requiring a page reload.
6. IF the in-memory transaction array is empty, THEN THE Chart SHALL display a single grey segment labelled
   "No Data" with no JavaScript error thrown, rather than a blank canvas.
7. WHEN the App initialises, THE Chart SHALL render with data derived from the transaction array loaded from
   LocalStorage; IF that array is empty, THE Chart SHALL render the empty-state defined in criterion 6.

---

### Requirement 6: Responsive and Accessible UI

**User Story:** As a user on any device, I want the application to be easy to read and use on both desktop
and mobile screens, so that I can manage my expenses from my phone or computer.

#### Acceptance Criteria

1. THE App SHALL apply a mobile-first CSS layout so that at viewport widths of 320 px and above all
   content is visible without horizontal scrolling and no content is clipped outside the viewport.
2. WHEN the viewport width is 768 px or wider, THE App SHALL apply a multi-column layout that makes better
   use of the available horizontal space.
3. THE App SHALL define all colour values and the typography scale (font-size, line-height, font-family)
   using CSS custom properties declared in `css/style.css`.
4. THE App SHALL use only the single stylesheet `css/style.css` and the single script `js/main.js` for all
   styling and application logic respectively.
5. THE App SHALL avoid inline `style` attributes on any HTML element; all visual styles SHALL be applied
   through CSS class selectors defined in `css/style.css`.
6. THE Transaction_Form SHALL use `<label>` elements associated to their controls via `for`/`id` pairs so
   that activating a label focuses the corresponding input.
7. THE App SHALL ensure all interactive controls (buttons, inputs, select) have a minimum touch-target size
   of 44 x 44 px on viewport widths below 768 px.
8. THE App SHALL provide sufficient colour contrast between text and background so that normal text meets
   a contrast ratio of at least 4.5:1 and large text and UI components meet at least 3:1, in accordance
   with WCAG 2.1 AA guidelines.
9. THE App SHALL work correctly in the latest stable releases of Chrome, Firefox, Edge, and Safari such
   that no uncaught JavaScript errors are thrown, no layout sections are missing, and all interactive
   controls are functional, without polyfills or transpilation.

---

### Requirement 7: Application Initialisation

**User Story:** As a user, I want the application to load my existing data immediately when I open the page,
so that I never start from a blank state after a refresh.

#### Acceptance Criteria

1. WHEN the page finishes loading, THE App SHALL read transactions from LocalStorage before rendering the
   Transaction_List, Total_Display, or Chart.
2. WHEN the page finishes loading with existing transactions in LocalStorage, THE App SHALL display those
   transactions in the Transaction_List, the correct total in the Total_Display, and the correct
   distribution in the Chart.
3. IF LocalStorage contains malformed or unparseable data, THEN THE App SHALL discard the corrupted data,
   initialise with an empty transaction array, and display the Transaction_List, Total_Display, and Chart
   in their empty states.
4. WHEN the `DOMContentLoaded` event fires, THE App SHALL complete the initial render within 100
   milliseconds on a device with at least 2 GB of RAM and a mid-range mobile processor.
5. IF LocalStorage is unavailable or throws an access error, THEN THE App SHALL initialise with an empty
   transaction array and render the Transaction_List, Total_Display, and Chart in their empty states.

---

## Optional Features

---

### Requirement 8: Dark / Light Mode Toggle

**User Story:** As a user, I want to switch between a dark and a light colour theme, so that I can use the
application comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL render a toggle control that is visible at all viewport widths, labelled with text or an
   icon identifying both "light" and "dark" states, and includes an `aria-label` attribute indicating the
   current active theme.
2. WHEN the user activates the theme toggle, THE App SHALL add or replace exactly one theme class
   (`light-theme` or `dark-theme`) on the root `<html>` element, causing all colour values defined via CSS
   custom properties to reflect the selected theme within one animation frame.
3. WHEN the user activates the theme toggle, THE App SHALL write the selected theme value as a string
   (`"light"` or `"dark"`) to a single LocalStorage key named `"theme"`.
4. WHEN the App initialises, THE App SHALL read the `"theme"` key from LocalStorage and apply the
   corresponding theme class to the root `<html>` element before any CSS transitions or
   JavaScript-driven rendering executes, so that no visible colour flash occurs on page load.
5. IF no `"theme"` key is stored in LocalStorage, THEN THE App SHALL apply the `light-theme` class to the
   root `<html>` element as the default and update the toggle control to reflect the light theme state.
6. IF the user's operating system preference (`prefers-color-scheme`) is `dark` and no `"theme"` key is
   stored in LocalStorage, THEN THE App SHALL apply the `dark-theme` class to the root `<html>` element as
   the default instead of the light theme.

---

### Requirement 9: Sort Transactions

**User Story:** As a user, I want to sort my transaction list by amount or by category, so that I can
quickly find the highest expenses or group spending by type.

#### Acceptance Criteria

1. THE App SHALL render sort controls that allow the user to sort the Transaction_List by amount ascending,
   amount descending, category alphabetical A-Z, or restore the default insertion order.
2. WHEN the user selects a sort option, THE App SHALL re-render the Transaction_List in the chosen order
   within 100 milliseconds without modifying the underlying storage order in LocalStorage.
3. WHEN two or more transactions are tied on the active sort key (same amount or same category), THE App
   SHALL break the tie by preserving their original insertion order relative to each other.
4. WHEN a new transaction is added while a sort option is active, THE App SHALL insert the new transaction
   into the Transaction_List in a position consistent with the currently active sort order.
5. WHEN a transaction is deleted while a sort option is active, THE App SHALL re-render the
   Transaction_List maintaining the currently active sort order.
6. WHEN the user selects the default insertion order option, THE App SHALL re-render the Transaction_List
   in the original order that transactions were added, as preserved in LocalStorage.

---

### Requirement 10: Budget Limit Warning

**User Story:** As a user, I want to set a spending budget limit and receive a visual warning when my total
spending exceeds it, so that I can stay within my financial goals.

#### Acceptance Criteria

1. THE App SHALL render an input field and a confirmation control that allow the user to set a numeric
   Budget_Limit value in the range 0.01 to 999,999,999.99.
2. WHEN the user sets a Budget_Limit, THE App SHALL persist the value to LocalStorage under a dedicated
   key and immediately evaluate whether the current total spending exceeds it.
3. WHILE the total spending is less than or equal to the Budget_Limit, THE App SHALL display the
   Total_Display without any warning class or warning-colour styling applied.
4. WHEN the total spending exceeds the Budget_Limit, THE App SHALL apply a distinct visual highlight (e.g.
   a warning colour or border) to the Total_Display to indicate the limit has been exceeded.
5. WHEN the total spending changes (due to adding or deleting a transaction) and the new total no longer
   exceeds the Budget_Limit, THE App SHALL remove the warning highlight from the Total_Display; WHEN the
   new total exceeds the Budget_Limit, THE App SHALL apply the warning highlight.
6. IF the Budget_Limit input contains a non-positive number, a number outside the range 0.01 to
   999,999,999.99, or non-numeric text, THEN THE App SHALL display an error message and decline to save
   the invalid value.
7. WHEN the App initialises, THE App SHALL read the stored Budget_Limit from LocalStorage (if present and
   valid); IF the stored value is malformed or out of range, THE App SHALL discard it and apply no
   budget-limit styling; ELSE THE App SHALL apply the appropriate visual state to the Total_Display based
   on the loaded total spending.
