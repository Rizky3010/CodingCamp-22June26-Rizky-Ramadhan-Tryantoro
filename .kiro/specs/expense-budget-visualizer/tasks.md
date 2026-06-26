# Implementation Plan: Expense and Budget Visualizer

## Overview

Implement a zero-backend, single-page expense tracker as three static files (`index.html`, `css/style.css`, `js/app.js`). The implementation follows the unidirectional data-flow architecture defined in the design: Storage → State → Renderer, wired together in a `DOMContentLoaded` bootstrap. Property-based tests use **fast-check** and unit tests use **Vitest**.

---

## Tasks

- [ ] 1. Set up project structure and testing infrastructure
  - Create the directory layout: `css/`, `js/`, and a `tests/` folder for Vitest + fast-check tests
  - Initialise a minimal `package.json` (dev dependencies only: `vitest`, `fast-check`) so tests can run with `npx vitest --run`; the app itself still opens as a plain `file://` URL
  - Create placeholder files: `index.html`, `css/style.css`, `js/app.js`
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Build the HTML skeleton (`index.html`)
  - [x] 2.1 Write semantic HTML structure with CDN Chart.js script tag
    - Include `<head>` with `<link rel="stylesheet" href="css/style.css">` and Chart.js CDN `<script>` tag
    - Add landmark elements: `#balance-display`, `#expense-form` (with `#item-name`, `#amount`, `#category` select, submit button, and an inline `#form-error` container), `#transaction-list` (`<ul>`), and `#pie-chart` (`<canvas>`) plus a `#chart-placeholder` `<p>` for the empty state
    - Add `<script src="js/app.js" defer></script>` at end of `<body>`
    - _Requirements: 1.1, 2.1, 2.2, 5.5, 9.1, 9.2_

- [x] 3. Implement the Validator (`js/app.js` — Validator section)
  - [x] 3.1 Implement the `validate(name, amountStr, category)` pure function
    - Return `{ valid: true, errors: {} }` when `name.trim().length > 0`, `parseFloat(amountStr) > 0 && isFinite(parseFloat(amountStr))`, and `category` is one of `"Food"`, `"Transport"`, `"Fun"`
    - Return `{ valid: false, errors: { name?, amount?, category? } }` with per-field messages otherwise
    - _Requirements: 2.3, 2.4_

  - [ ]* 3.2 Write property test — Property 1: Validator rejects whitespace-only names
    - **Property 1: Validator rejects whitespace-only names**
    - Generator: `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` with minimum length 1
    - Assert `validate(ws, "10", "Food").valid === false` and `errors.name` is non-empty
    - Tag: `// Feature: expense-budget-visualizer, Property 1: Validator rejects whitespace-only names`
    - **Validates: Requirements 2.3, 2.4**

  - [ ]* 3.3 Write property test — Property 2: Validator rejects non-positive amounts
    - **Property 2: Validator rejects non-positive amounts**
    - Generator: arbitrary non-positive numbers, `NaN`, `Infinity`, and non-numeric strings
    - Assert `validate("Item", bad, "Food").valid === false` and `errors.amount` is non-empty
    - Tag: `// Feature: expense-budget-visualizer, Property 2: Validator rejects non-positive amounts`
    - **Validates: Requirements 2.3, 2.4**

  - [ ]* 3.4 Write unit tests for Validator
    - Test cases: empty name, negative amount, zero amount, `"NaN"` string, valid inputs, invalid category string
    - _Requirements: 2.3, 2.4_

- [x] 4. Implement Storage (`js/app.js` — Storage section)
  - [x] 4.1 Implement `StorageLoad()` and `StorageSave(transactions)`
    - `StorageLoad`: read and JSON-parse `"expense_transactions"` from `localStorage`; catch `SecurityError`, `SyntaxError`, and missing-key cases, returning `[]` on any failure
    - `StorageSave`: JSON-stringify and write to `localStorage`; catch `QuotaExceededError` with a `console.warn`
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 4.2 Write property test — Property 6: Storage round-trip preserves all fields
    - **Property 6: Storage round-trip preserves all transaction fields**
    - Generator: arbitrary arrays of valid Transaction objects (id, name, amount, category, timestamp)
    - Assert `deepEqual(StorageLoad(), arr)` after `StorageSave(arr)`
    - Tag: `// Feature: expense-budget-visualizer, Property 6: Storage round-trip preserves all transaction fields`
    - **Validates: Requirements 6.1, 6.2, 6.3**

  - [ ]* 4.3 Write property test — Property 7: Malformed localStorage yields empty array
    - **Property 7: Malformed or missing localStorage yields an empty array**
    - Generator: arbitrary non-JSON strings and `null`
    - Inject the bad value into `localStorage` directly, then assert `StorageLoad()` returns `[]` and does not throw
    - Tag: `// Feature: expense-budget-visualizer, Property 7: Malformed or missing localStorage yields an empty array`
    - **Validates: Requirements 6.4**

  - [ ]* 4.4 Write unit tests for Storage
    - Test: key absent → `[]`; key contains `"not-json"` → `[]`; valid JSON → correct array
    - _Requirements: 6.3, 6.4_

- [x] 5. Implement State (`js/app.js` — State section)
  - [x] 5.1 Implement `addTransaction(t)`, `deleteTransaction(id)`, and `getTransactions()`
    - `addTransaction`: prepend to in-memory array, call `StorageSave`
    - `deleteTransaction`: filter array by id, call `StorageSave`; no-op if id not found
    - `getTransactions`: return shallow copy of the array
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 6.1, 6.2_

  - [ ]* 5.2 Write property test — Property 3: Adding a transaction grows list by exactly one
    - **Property 3: Adding a transaction grows the list by exactly one**
    - Generator: arbitrary list of N valid transactions + one new valid transaction T
    - Assert `getTransactions().length === N + 1` after `addTransaction(T)`
    - Tag: `// Feature: expense-budget-visualizer, Property 3: Adding a transaction grows the list by exactly one`
    - **Validates: Requirements 3.1, 3.4**

  - [ ]* 5.3 Write property test — Property 4: Deleting a transaction shrinks the list by one and removes the correct entry
    - **Property 4: Deleting a transaction shrinks the list by exactly one and removes the correct entry**
    - Generator: arbitrary list ≥ 1 transaction, pick random T from list
    - Assert `getTransactions().length === N - 1` and no element has `id === T.id`
    - Tag: `// Feature: expense-budget-visualizer, Property 4: Deleting a transaction shrinks the list by exactly one`
    - **Validates: Requirements 3.5, 3.6**

  - [ ]* 5.4 Write property test — Property 8: Newest transaction appears first in the list
    - **Property 8: Newest transaction appears first in the list**
    - Generator: arbitrary sequence of valid transactions added in order
    - Assert `getTransactions()[0].id === last added transaction's id`
    - Tag: `// Feature: expense-budget-visualizer, Property 8: Newest transaction appears first in the list`
    - **Validates: Requirements 3.3**

  - [ ]* 5.5 Write unit tests for State
    - Test: `addTransaction` then `getTransactions` → length +1; `deleteTransaction` removes correct entry; delete non-existent id → no change; `getTransactions` returns copy (mutation of result does not affect state)
    - _Requirements: 3.1, 3.3, 3.5, 3.6_

- [ ] 6. Checkpoint — Ensure all logic tests pass
  - Run `npx vitest --run` and confirm all Validator, Storage, and State tests pass before proceeding to the Renderer. Ask the user if any failures arise.

- [x] 7. Implement Renderer (`js/app.js` — Renderer section)
  - [x] 7.1 Implement `RendererInit(chartInstance)` and internal helper `renderList(transactions)`
    - `RendererInit`: store chart instance reference for later `.update()` calls
    - `renderList`: clear `#transaction-list`, build one `<li>` per transaction showing `name`, formatted `amount`, `category`, and a delete `<button data-delete-id="…">`; most-recent entry first (already ordered by State)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 7.2 Implement `renderBalance(transactions)` helper
    - Sum all `amount` values; write the result formatted to two decimal places into `#balance-display`; display `0` when array is empty
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 7.3 Implement `renderChart(transactions)` helper and `RendererRender(transactions)` orchestrator
    - `renderChart`: aggregate amounts per category (`Food`, `Transport`, `Fun`); update Chart.js instance data and call `.update()`; hide `#pie-chart` canvas and show `#chart-placeholder` when all sums are zero, otherwise show canvas and hide placeholder
    - `RendererRender`: call `renderList`, `renderBalance`, `renderChart` in sequence
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [ ]* 7.4 Write property test — Property 5: Balance equals sum of all transaction amounts
    - **Property 5: Balance equals the sum of all transaction amounts**
    - Generator: arbitrary list of valid transactions
    - Assert `computedBalance(list) === list.reduce((s, t) => s + t.amount, 0)` (test the pure balance calculation function)
    - Tag: `// Feature: expense-budget-visualizer, Property 5: Balance equals the sum of all transaction amounts`
    - **Validates: Requirements 4.1, 4.2, 4.3**

  - [ ]* 7.5 Write property test — Property 9: Pie-chart category totals match aggregated amounts
    - **Property 9: Pie-chart category totals match aggregated amounts**
    - Generator: arbitrary list of valid transactions
    - Assert that for each category C in `["Food","Transport","Fun"]`, `chartData[C] === transactions.filter(t => t.category === C).reduce((s,t) => s+t.amount, 0)`
    - Tag: `// Feature: expense-budget-visualizer, Property 9: Pie-chart category totals match aggregated amounts`
    - **Validates: Requirements 5.1, 5.3**

  - [ ]* 7.6 Write unit tests for Renderer helpers
    - Test `renderBalance` with empty array → `0`; with mixed amounts → correct sum at two decimal places
    - Test `renderChart` aggregation logic with single-category and mixed-category inputs
    - _Requirements: 4.1, 4.3, 5.1, 5.4_

- [x] 8. Implement Event Wiring and Bootstrap (`js/app.js` — IIFE section)
  - [x] 8.1 Wire `DOMContentLoaded` bootstrap
    - Create Chart.js `Pie` instance on `#pie-chart` canvas with the three-category data shape defined in the design; pass instance to `RendererInit`
    - Call `StorageLoad()` to hydrate State, then call `RendererRender(getTransactions())`
    - Add `crypto.randomUUID` fallback (`Math.random`-based UUID) for environments where it is unavailable
    - _Requirements: 1.4, 5.5, 6.3, 7.2_

  - [x] 8.2 Wire form submission handler
    - Listen for `submit` on `#expense-form`; call `validate`; display per-field errors in `#form-error` if invalid (do NOT create transaction); on success call `addTransaction`, invoke `RendererRender`, and reset the form
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 8.2_

  - [x] 8.3 Wire delegated delete handler and Chart.js CDN failure guard
    - Attach a delegated `click` listener on `#transaction-list` that matches `[data-delete-id]` buttons; call `deleteTransaction(id)` and `RendererRender`
    - Add a `window.onerror` or Chart.js load-check: if Chart.js fails to load, hide `#pie-chart` canvas and show `<p class="chart-error">Chart unavailable</p>`
    - _Requirements: 3.5, 3.6, 4.2, 5.3, 8.2_

- [x] 9. Implement CSS styling (`css/style.css`)
  - [x] 9.1 Write layout and typography styles
    - Apply a consistent typographic scale: at least two heading levels (`h1`, `h2`) and body text `font-size ≥ 14px`
    - Use Flexbox or CSS Grid to lay out the four main sections (form, balance, list, chart) with clear visual grouping via spacing and/or borders
    - Ensure the layout is usable from 320 px to 1920 px viewport width without horizontal scrolling (use `max-width`, `min-width`, fluid units)
    - _Requirements: 9.1, 9.2, 9.5_

  - [x] 9.2 Write interactive element and colour styles
    - Style the submit button and delete controls with a visually distinct appearance (background color, border, cursor pointer)
    - Apply colour contrast ratios meeting WCAG 2.1 Level AA for all text and interactive elements (minimum 4.5:1 for normal text, 3:1 for large text and UI components)
    - Style the `#transaction-list` container with a fixed max-height and `overflow-y: auto` to enable scrolling when entries exceed the visible area
    - Add `display: none` rule for `#chart-placeholder` (shown via JS) and for `#pie-chart` canvas in empty state
    - _Requirements: 3.2, 9.3, 9.4_

- [x] 10. Checkpoint — Full integration review
  - Open `index.html` directly in a browser (`file://` URL); manually verify: initial render, add transactions across all three categories, observe list/balance/chart update, refresh page and confirm persistence, delete transactions, confirm balance and chart empty state. Ask the user if any issues arise.

- [x] 11. Final checkpoint — Ensure all tests pass
  - Run `npx vitest --run` and confirm every unit and property test passes.
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP build
- All property tests must be tagged with `// Feature: expense-budget-visualizer, Property N: …` as specified in the design
- The app must remain openable as a plain `file://` URL — do not add any bundler or server requirement to `index.html`
- `package.json` and `node_modules` are for testing only; they are not part of the app's runtime
- Checkpoints (tasks 6, 10, 11) are manual validation gates; no code to implement

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1"] },
    { "id": 1, "tasks": ["3.1", "4.1", "5.1"] },
    { "id": 2, "tasks": ["3.2", "3.3", "3.4", "4.2", "4.3", "4.4", "5.2", "5.3", "5.4", "5.5"] },
    { "id": 3, "tasks": ["7.1", "7.2", "7.3"] },
    { "id": 4, "tasks": ["7.4", "7.5", "7.6", "8.1"] },
    { "id": 5, "tasks": ["8.2", "8.3"] },
    { "id": 6, "tasks": ["9.1", "9.2"] }
  ]
}
```
