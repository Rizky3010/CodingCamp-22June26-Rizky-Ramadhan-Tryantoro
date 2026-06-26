# Requirements Document

## Introduction

The Expense and Budget Visualizer is a client-side web application that enables users to track personal expenses by recording transactions with a name, amount, and category. The application displays a running total balance, a scrollable transaction list with delete capability, and a live pie chart that visualizes spending distribution by category. All data persists in the browser's Local Storage with no backend server required. The app is delivered as a single HTML page with exactly one CSS file and one JavaScript file.

---

## Glossary

- **App**: The Expense and Budget Visualizer web application.
- **Transaction**: A single expense entry composed of an Item Name, an Amount, and a Category.
- **Item_Name**: A non-empty text label that identifies a transaction (e.g., "Lunch", "Bus fare").
- **Amount**: A positive numeric value representing the cost of a transaction in the user's local currency.
- **Category**: One of three fixed values — `Food`, `Transport`, or `Fun` — that classifies a transaction.
- **Transaction_List**: The scrollable UI region that renders all stored transactions.
- **Balance_Display**: The UI element at the top of the page that shows the computed total of all transaction amounts.
- **Pie_Chart**: A circular chart rendered by Chart.js that visualises the sum of amounts per Category.
- **Input_Form**: The HTML form containing the Item Name field, Amount field, Category selector, and Submit button.
- **Validator**: The client-side logic that checks field completeness and amount validity before a transaction is accepted.
- **Storage**: The browser's Local Storage API used to persist transaction data.
- **Renderer**: The JavaScript module responsible for re-drawing the Transaction_List, Balance_Display, and Pie_Chart after any data change.

---

## Requirements

### Requirement 1: Project Structure

**User Story:** As a developer, I want the project to follow a strict single-file-per-folder rule, so that the codebase remains clean and maintainable.

#### Acceptance Criteria

1. THE App SHALL be delivered as exactly one HTML file at the project root.
2. THE App SHALL contain exactly one CSS file located inside a `css/` directory.
3. THE App SHALL contain exactly one JavaScript file located inside a `js/` directory.
4. THE App SHALL not require a backend server to run; opening the HTML file in a browser SHALL fully launch the application.

---

### Requirement 2: Input Form

**User Story:** As a user, I want to fill in a form with an item name, amount, and category and submit it, so that a new transaction is recorded.

#### Acceptance Criteria

1. THE Input_Form SHALL display a text field for Item_Name, a numeric field for Amount, and a dropdown selector offering exactly three options: `Food`, `Transport`, and `Fun`.
2. THE Input_Form SHALL display a submit button that, when activated, triggers transaction creation.
3. WHEN the submit button is activated, THE Validator SHALL verify that the Item_Name field is non-empty, the Amount field contains a positive numeric value, and a Category has been selected.
4. IF the Validator detects that any required field is empty or the Amount is not a positive number, THEN THE Input_Form SHALL display an inline validation message identifying the missing or invalid field and SHALL NOT create a transaction.
5. WHEN all fields pass validation, THE App SHALL add the new Transaction to Storage and invoke the Renderer.
6. WHEN a transaction is successfully submitted, THE Input_Form SHALL reset all fields to their default empty/placeholder state.

---

### Requirement 3: Transaction List

**User Story:** As a user, I want to see all my recorded transactions in a scrollable list, so that I can review and manage my expenses.

#### Acceptance Criteria

1. THE Transaction_List SHALL display every stored Transaction, showing Item_Name, Amount, and Category for each entry.
2. WHILE the number of transactions exceeds the visible area of the Transaction_List, THE Transaction_List SHALL be scrollable.
3. THE Transaction_List SHALL display transactions in the order they were added, with the most recent transaction appearing at the top.
4. WHEN a new transaction is added or an existing transaction is deleted, THE Renderer SHALL update the Transaction_List without requiring a page reload.
5. THE Transaction_List SHALL render a delete control for each transaction entry.
6. WHEN the delete control for a transaction is activated, THE App SHALL remove that transaction from Storage and invoke the Renderer.

---

### Requirement 4: Total Balance

**User Story:** As a user, I want to see my total spending displayed prominently, so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE Balance_Display SHALL appear at the top of the page and SHALL show the sum of the Amount values of all stored transactions.
2. WHEN the set of stored transactions changes (transaction added or deleted), THE Renderer SHALL recalculate and update the Balance_Display within the same render cycle.
3. WHILE no transactions are stored, THE Balance_Display SHALL show a value of `0`.

---

### Requirement 5: Visual Pie Chart

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going at a glance.

#### Acceptance Criteria

1. THE Pie_Chart SHALL display one segment per Category that has at least one transaction, sized proportionally to the total Amount spent in that Category.
2. THE Pie_Chart SHALL assign a distinct, consistent color to each of the three Categories (`Food`, `Transport`, `Fun`).
3. WHEN the set of stored transactions changes, THE Renderer SHALL update the Pie_Chart within the same render cycle without a page reload.
4. WHILE no transactions are stored, THE Pie_Chart SHALL display an empty or placeholder state that does not render a misleading chart.
5. WHERE Chart.js is used as the charting library, THE App SHALL load Chart.js via a CDN link and SHALL NOT bundle it as a local file.

---

### Requirement 6: Data Persistence

**User Story:** As a user, I want my transactions to be saved between browser sessions, so that I do not lose my expense history when I close or refresh the page.

#### Acceptance Criteria

1. WHEN a transaction is created, THE Storage SHALL serialize the updated transaction array to Local Storage under a defined key.
2. WHEN a transaction is deleted, THE Storage SHALL serialize the updated transaction array to Local Storage, removing the deleted entry.
3. WHEN the App initialises on page load, THE Storage SHALL read the transaction array from Local Storage and pass it to the Renderer before any user interaction.
4. IF Local Storage is unavailable or the stored data is malformed, THEN THE Storage SHALL initialise with an empty transaction array and SHALL NOT throw an unhandled exception.

---

### Requirement 7: Browser Compatibility

**User Story:** As a user, I want the app to work in any modern browser, so that I can use it regardless of my preferred browser.

#### Acceptance Criteria

1. THE App SHALL function correctly in the current stable releases of Chrome, Firefox, Edge, and Safari.
2. THE App SHALL use only standard HTML5, CSS3, and ECMAScript 2017 (ES8) or later language features that are natively supported in the browsers listed in criterion 1.
3. THE App SHALL not depend on browser-specific prefixes or non-standard APIs.

---

### Requirement 8: Performance

**User Story:** As a user, I want the app to load quickly and respond instantly to my interactions, so that I am not slowed down during normal use.

#### Acceptance Criteria

1. WHEN the App is opened by loading the HTML file from the local filesystem, THE App SHALL render the full initial UI within 2 seconds on a modern desktop device with no network throttling.
2. WHEN a transaction is added or deleted, THE Renderer SHALL complete the UI update within 200 milliseconds.
3. WHILE the user is interacting with the Input_Form, THE App SHALL not block the browser's main thread in a way that causes visible input lag.

---

### Requirement 9: Visual Design and Usability

**User Story:** As a user, I want a clean, readable interface with clear visual hierarchy, so that the app is easy and pleasant to use.

#### Acceptance Criteria

1. THE App SHALL apply a consistent typographic scale with at least two distinct heading levels and a body text size of no less than 14px.
2. THE App SHALL use visual grouping (spacing, borders, or background contrast) to distinguish the Input_Form, Balance_Display, Transaction_List, and Pie_Chart from one another.
3. THE App SHALL use color contrast ratios that meet WCAG 2.1 Level AA for all text and interactive elements.
4. THE Input_Form's submit button and each transaction's delete control SHALL have a visually distinct appearance that communicates their interactive nature.
5. THE App SHALL be usable on viewport widths from 320px to 1920px without horizontal scrolling or overlapping elements.
