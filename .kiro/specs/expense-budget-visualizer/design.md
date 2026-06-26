# Design Document — Expense and Budget Visualizer

## Overview

The Expense and Budget Visualizer is a self-contained, client-side single-page application (SPA) delivered as one HTML file. It lets users record personal expense transactions (item name, amount, category), view them in a scrollable list, monitor a running total, and understand spending distribution through a live pie chart. Every transaction is persisted in the browser's `localStorage` so data survives page refreshes and browser restarts. No server, build step, or package manager is required — opening `index.html` in any modern browser is sufficient.

### Key Design Goals

- **Zero-backend simplicity**: plain HTML + CSS + JS, no frameworks, no bundler.
- **Immediate feedback**: every add/delete operation triggers a full re-render in under 200 ms.
- **Offline resilience**: all state lives in `localStorage`; the app never makes network calls (except loading Chart.js from CDN on first open).
- **Maintainability**: three strictly-separated layers — Storage, State, Renderer — with a thin event-wiring layer on top.

---

## Architecture

The app follows a **unidirectional data flow** pattern:

```
User Interaction
      │
      ▼
 Input_Form / Delete Control
      │  (validate → mutate)
      ▼
  State Module  ◄──── localStorage (hydrate on init)
      │  (persist → notify)
      ▼
  Renderer Module
      │  (re-draws)
      ▼
   DOM / Chart.js
```

### Layer Responsibilities

| Layer | File(s) | Responsibility |
|---|---|---|
| **Markup** | `index.html` | Semantic structure, CDN `<script>` for Chart.js |
| **Style** | `css/style.css` | Layout, typography, WCAG-compliant colours, responsive rules |
| **Application Logic** | `js/app.js` | Validator, Storage, State, Renderer, event wiring |
| **External Library** | Chart.js (CDN) | Pie-chart rendering |

All JavaScript lives in a single `js/app.js` file, internally divided into four logical modules via plain functions and closures (no ES modules needed, keeping the app openable as a local `file://` URL without CORS issues).

### Mermaid Diagram

```mermaid
flowchart TD
    A[User opens index.html] --> B[Storage.init — read localStorage]
    B --> C[Renderer.render — draw list + balance + chart]
    C --> D[User fills Input_Form]
    D --> E{Validator.validate}
    E -- invalid --> F[Show inline error message]
    E -- valid --> G[State.addTransaction]
    G --> H[Storage.save]
    H --> I[Renderer.render]
    J[User clicks Delete] --> K[State.deleteTransaction]
    K --> H
```

---

## Components and Interfaces

### 1. Validator

Stateless set of pure functions that inspect raw form values.

```js
/**
 * @param {string} name
 * @param {string} amountStr
 * @param {string} category
 * @returns {{ valid: boolean, errors: { name?: string, amount?: string, category?: string } }}
 */
function validate(name, amountStr, category)
```

- Returns `valid: true` only when:
  - `name.trim().length > 0`
  - `parseFloat(amountStr) > 0` and `isFinite(parseFloat(amountStr))`
  - `category` is one of `"Food"`, `"Transport"`, `"Fun"`
- Returns `valid: false` with a per-field `errors` map otherwise.

### 2. Storage

Thin wrapper around `localStorage`. All serialisation/deserialisation happens here.

```js
const STORAGE_KEY = "expense_transactions";

/** @returns {Transaction[]} */
function StorageLoad()

/** @param {Transaction[]} transactions */
function StorageSave(transactions)
```

- `StorageLoad`: reads `localStorage.getItem(STORAGE_KEY)`, JSON-parses it; returns `[]` on any error (missing key, malformed JSON, SecurityError).
- `StorageSave`: calls `localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions))`; swallows `QuotaExceededError` with a console warning.

### 3. State

Holds the in-memory array of transactions and exposes mutating operations.

```js
/** @type {Transaction[]} */
let transactions = [];

/** @param {Transaction} t — adds to front of array */
function addTransaction(t)

/** @param {string} id — removes by id */
function deleteTransaction(id)

/** @returns {Transaction[]} — returns shallow copy */
function getTransactions()
```

- `addTransaction` prepends (newest-first display order).
- Each mutation calls `StorageSave(transactions)` immediately after updating the array.
- `getTransactions` returns a shallow copy to prevent external mutation.

### 4. Renderer

Responsible for all DOM writes. Called once after every state mutation. Holds a reference to the Chart.js chart instance to call `.update()` rather than re-creating the canvas.

```js
/** Call once on DOMContentLoaded to wire the chart instance */
function RendererInit(chartInstance)

/** Full re-render: list + balance + chart */
function RendererRender(transactions)
```

Internal helpers:

| Helper | What it does |
|---|---|
| `renderList(transactions)` | Clears `#transaction-list`, appends one `<li>` per transaction |
| `renderBalance(transactions)` | Sums amounts, writes to `#balance-display` |
| `renderChart(transactions)` | Aggregates amounts by category, pushes data to Chart.js instance |

### 5. Event Wiring (IIFE bootstrap)

Runs inside a `DOMContentLoaded` listener:

1. Creates the Chart.js `Pie` instance on `#pie-chart` canvas.
2. Calls `RendererInit(chartInstance)`.
3. Loads transactions via `StorageLoad()`, hydrates `State`.
4. Calls `RendererRender(getTransactions())`.
5. Attaches `submit` listener to `#expense-form`.
6. Attaches delegated `click` listener to `#transaction-list` (matches `[data-delete-id]`).

---

## Data Models

### Transaction

```js
/**
 * @typedef {Object} Transaction
 * @property {string}  id        — UUID v4 generated at creation time (crypto.randomUUID())
 * @property {string}  name      — Item_Name (non-empty, trimmed)
 * @property {number}  amount    — positive float, stored as JS number
 * @property {Category} category — "Food" | "Transport" | "Fun"
 * @property {number}  timestamp — Date.now() at creation, used for sort order
 */
```

### Category

```js
/** @typedef {"Food"|"Transport"|"Fun"} Category */
const CATEGORIES = ["Food", "Transport", "Fun"];
```

### Chart Data Shape

```js
// Passed to Chart.js data.datasets[0]
{
  labels: ["Food", "Transport", "Fun"],          // always all three
  datasets: [{
    data:            [number, number, number],   // summed amounts; 0 when empty
    backgroundColor: ["#FF6384", "#36A2EB", "#FFCE56"],
    hoverOffset: 4
  }]
}
```

When all amounts are 0 (no transactions), Chart.js receives `data: [0, 0, 0]` and the chart is hidden via CSS (`display: none`) while a placeholder `<p>` is shown instead.

### localStorage Schema

```
Key:   "expense_transactions"
Value: JSON array of Transaction objects
       e.g. [{"id":"…","name":"Lunch","amount":12.5,"category":"Food","timestamp":1718000000000}]
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Validator rejects whitespace-only names

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), the Validator SHALL return `valid: false` with a non-empty `errors.name` field, and no transaction shall be created.

**Validates: Requirements 2.3, 2.4**

---

### Property 2: Validator rejects non-positive amounts

*For any* Amount input that is zero, negative, `NaN`, `Infinity`, or a non-numeric string, the Validator SHALL return `valid: false` with a non-empty `errors.amount` field.

**Validates: Requirements 2.3, 2.4**

---

### Property 3: Adding a transaction grows the list by exactly one

*For any* transaction list of length N and any valid transaction T, calling `addTransaction(T)` SHALL result in `getTransactions().length === N + 1`.

**Validates: Requirements 3.1, 3.4**

---

### Property 4: Deleting a transaction shrinks the list by exactly one and removes the correct entry

*For any* transaction list containing transaction T (identified by `T.id`), calling `deleteTransaction(T.id)` SHALL result in `getTransactions().length === N - 1` and no element of the resulting list having `id === T.id`.

**Validates: Requirements 3.5, 3.6**

---

### Property 5: Balance equals the sum of all transaction amounts

*For any* set of transactions, the value rendered in the Balance_Display SHALL equal `transactions.reduce((sum, t) => sum + t.amount, 0)`, rounded to two decimal places. When the set is empty the displayed value SHALL be `0`.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 6: Storage round-trip preserves all transaction fields

*For any* array of Transaction objects, serialising it with `StorageSave` and then immediately deserialising it with `StorageLoad` SHALL produce an array that is deeply equal to the original (same length, same ids, names, amounts, categories, timestamps).

**Validates: Requirements 6.1, 6.2, 6.3**

---

### Property 7: Malformed or missing localStorage yields an empty array

*For any* malformed string stored under the storage key (invalid JSON, `null`, or an absent key), `StorageLoad` SHALL return `[]` without throwing.

**Validates: Requirements 6.4**

---

### Property 8: Newest transaction appears first in the list

*For any* sequence of valid transactions added in chronological order, `getTransactions()[0]` SHALL always be the most-recently-added transaction (the one with the greatest `timestamp`).

**Validates: Requirements 3.3**

---

### Property 9: Pie-chart category totals match aggregated amounts

*For any* set of transactions, the data array passed to Chart.js SHALL satisfy: for each category C in `["Food","Transport","Fun"]`, `chartData[C] === transactions.filter(t => t.category === C).reduce((s,t) => s+t.amount, 0)`.

**Validates: Requirements 5.1, 5.3**

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` unavailable (`SecurityError`) | `StorageLoad` catches and returns `[]`; `StorageSave` catches and logs a warning. App continues in-memory. |
| `localStorage` quota exceeded | `StorageSave` catches `QuotaExceededError`, logs a warning, and does **not** corrupt existing data. |
| Malformed JSON in `localStorage` | `JSON.parse` wrapped in try/catch; returns `[]` on failure. |
| Chart.js CDN fails to load | The canvas is hidden; a static `<p class="chart-error">` explains that the chart is unavailable. |
| `crypto.randomUUID` unavailable (very old browser) | Fallback to `Math.random`-based UUID string generation. |
| Delete called for non-existent id | `deleteTransaction` filters by id; if id not found, array is unchanged, no error thrown. |

---

## Testing Strategy

### Unit Tests (example-based)

Framework recommendation: **Vitest** (or Jest) — runs in Node, no browser required for logic tests.

Specific examples to cover:
- `validate("", "10", "Food")` → `valid: false`, `errors.name` present.
- `validate("Lunch", "-5", "Food")` → `valid: false`, `errors.amount` present.
- `validate("Lunch", "12.50", "Food")` → `valid: true`.
- `validate("Lunch", "12.50", "InvalidCat")` → `valid: false`, `errors.category` present.
- `StorageLoad` when key absent → `[]`.
- `StorageLoad` when key contains `"not-json"` → `[]`.
- `addTransaction` then `getTransactions` → length increases by 1.
- `deleteTransaction` → removes correct entry, others untouched.
- Balance calculation with mixed categories.

### Property-Based Tests

Framework recommendation: **fast-check** (JavaScript/TypeScript PBT library).

Each property test runs a **minimum of 100 iterations**.

| Property | Generator inputs | Assertion |
|---|---|---|
| Property 1 | Arbitrary whitespace-only strings | `validate(ws, "10", "Food").valid === false` |
| Property 2 | Arbitrary non-positive numbers, NaN, Infinity, non-numeric strings | `validate("Item", bad, "Food").valid === false` |
| Property 3 | Arbitrary list of N valid transactions + one new valid transaction | `len(after) === N + 1` |
| Property 4 | Arbitrary list ≥ 1 transaction, pick random T from list | `len(after) === N − 1 && !after.find(t => t.id === T.id)` |
| Property 5 | Arbitrary list of valid transactions | `balanceOf(list) === sum(list.map(t => t.amount))` |
| Property 6 | Arbitrary array of valid Transaction objects | `deepEqual(StorageLoad(StorageSave(arr)), arr)` |
| Property 7 | Arbitrary non-JSON strings and `null` | `StorageLoad() returns []` |
| Property 8 | Arbitrary sequence of valid transactions added in order | `getTransactions()[0].id === last added id` |
| Property 9 | Arbitrary list of valid transactions | Per-category sum in chart data matches filter-reduce result |

Tag each property test:
```
// Feature: expense-budget-visualizer, Property N: <property_text>
```

### Integration / Smoke Tests (browser)

- Open `index.html` in each target browser; verify the full UI renders within 2 s (Requirement 8.1).
- Add a transaction; verify list, balance, and chart update without reload (Requirement 3.4, 4.2, 5.3).
- Refresh page; verify transactions are restored from `localStorage` (Requirement 6.3).
- Add transactions across all three categories; verify pie chart shows three segments with correct proportions.
- Delete all transactions; verify balance shows `0` and chart shows placeholder (Requirements 4.3, 5.4).
- Resize viewport to 320 px; verify no horizontal scroll (Requirement 9.5).

### Accessibility Check

- Run axe-core or Lighthouse accessibility audit; target zero violations at WCAG 2.1 AA (Requirement 9.3).
- Keyboard-navigate through the form and delete controls.
- Verify all interactive elements have visible focus indicators.
