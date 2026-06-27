// js/app.js — Expense & Budget Visualizer
// Single-file version (NO app.logic.js needed)

(function () {
  "use strict";

  const STORAGE_KEY = "expense_transactions";
  const CATEGORIES = ["Food", "Transport", "Fun"];

  const CHART_COLORS = {
    Food: "#FF6384",
    Transport: "#36A2EB",
    Fun: "#FFCE56",
  };

  // ─────────────────────────────
  // VALIDATION
  // ─────────────────────────────
  function validate(name, amountStr, category) {
    const errors = {};

    if (!name || name.trim().length === 0) {
      errors.name = "Item name is required.";
    }

    const amount = parseFloat(amountStr);
    if (
      amountStr === "" ||
      amountStr == null ||
      isNaN(amount) ||
      !isFinite(amount) ||
      amount <= 0
    ) {
      errors.amount = "Amount must be a positive number.";
    }

    if (!CATEGORIES.includes(category)) {
      errors.category =
        "Please select a valid category (Food, Transport, or Fun).";
    }

    return { valid: Object.keys(errors).length === 0, errors };
  }

  // ─────────────────────────────
  // STORAGE
  // ─────────────────────────────
  function StorageLoad() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function StorageSave(transactions) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch (e) {
      console.warn("Storage error:", e);
    }
  }

  // ─────────────────────────────
  // STATE
  // ─────────────────────────────
  let _transactions = [];

  function addTransaction(t) {
    _transactions = [t, ..._transactions];
    StorageSave(_transactions);
  }

  function deleteTransaction(id) {
    _transactions = _transactions.filter((t) => t.id !== id);
    StorageSave(_transactions);
  }

  function getTransactions() {
    return _transactions.slice();
  }

  function initState() {
    _transactions = StorageLoad();
  }

  // ─────────────────────────────
  // ID GENERATOR
  // ─────────────────────────────
  function generateId() {
    if (crypto?.randomUUID) return crypto.randomUUID();

    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // ─────────────────────────────
  // RENDERER
  // ─────────────────────────────
  let _chart = null;

  function RendererInit(chartInstance) {
    _chart = chartInstance;
  }

  function renderList(transactions) {
    const list = document.getElementById("transaction-list");
    list.innerHTML = "";

    transactions.forEach((t) => {

  const limit =
    parseFloat(document.getElementById("spending-limit").value) || Infinity;

  const isOverLimit = t.amount > limit;

  const li = document.createElement("li");

  li.className =
    "transaction-item" +
    (isOverLimit ? " over-limit" : "");

  const badgeClass =
    "badge badge-" + t.category.toLowerCase();

      li.innerHTML = `
        <div class="transaction-info">
          <span class="transaction-name">
          ${isOverLimit ? "⚠️ " : ""}
          ${escapeHtml(t.name)}
          </span>
          <span class="transaction-meta">
            <span class="${badgeClass}">${escapeHtml(t.category)}</span>
          </span>
        </div>
        <span class="transaction-amount">$${t.amount.toFixed(2)}</span>
        <button class="btn-delete" data-delete-id="${t.id}">
          Delete
        </button>
      `;

      list.appendChild(li);
    });
  }

  function renderBalance(transactions) {
    const total = transactions.reduce((s, t) => s + t.amount, 0);
    document.getElementById("balance-display").textContent =
      "$" + total.toFixed(2);
  }

  function renderChart(transactions) {
    const canvas = document.getElementById("pie-chart");
    const placeholder = document.getElementById("chart-placeholder");

    const sums = { Food: 0, Transport: 0, Fun: 0 };

    transactions.forEach((t) => {
      if (sums[t.category] !== undefined) {
        sums[t.category] += t.amount;
      }
    });

    const total = sums.Food + sums.Transport + sums.Fun;

    if (total === 0) {
      canvas.style.display = "none";
      placeholder.style.display = "block";
    } else {
      canvas.style.display = "block";
      placeholder.style.display = "none";
    }

    if (_chart) {
      _chart.data.datasets[0].data = [
        sums.Food,
        sums.Transport,
        sums.Fun,
      ];
      _chart.update();
    }
  }

  function RendererRender(transactions) {
    const sorted = getSorted(transactions);

    renderList(sorted);
    renderBalance(transactions);
    renderChart(transactions);
}

  // ─────────────────────────────
  // UTIL
  // ─────────────────────────────
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function showErrors(errors) {
    const container = document.getElementById("form-error");
    const msgs = Object.values(errors);

    if (msgs.length === 0) {
      container.innerHTML = "";
      return;
    }

    if (msgs.length === 1) {
      container.textContent = msgs[0];
    } else {
      container.innerHTML = "<ul>" + msgs.map((m) => `<li>${m}</li>`).join("") + "</ul>";
    }
  }

  function clearErrors() {
    document.getElementById("form-error").innerHTML = "";
  }

  function getSorted(transactions) {
  const type = document.getElementById("sort-select")?.value || "default";

  const data = [...transactions];

  if (type === "amount-asc") {
    data.sort((a, b) => a.amount - b.amount); // murah → mahal
  }

  if (type === "amount-desc") {
    data.sort((a, b) => b.amount - a.amount); // mahal → murah
  }

  if (type === "category") {
    data.sort((a, b) => a.category.localeCompare(b.category));
  }

  return data;
}

  // ─────────────────────────────
  // BOOTSTRAP
  // ─────────────────────────────
  document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("sort-select").addEventListener("change", () => {
  RendererRender(getTransactions());
});

  document
  .getElementById("spending-limit")
  .addEventListener("input", () => {
    RendererRender(getTransactions());
  });
  
    // =====================
// THEME
// =====================

const themeBtn = document.getElementById("theme-toggle");

const savedTheme = localStorage.getItem("theme");

if (savedTheme === "dark") {
  document.body.classList.add("dark");
  themeBtn.checked = true;
}

themeBtn.addEventListener("change", function () {
  document.body.classList.toggle("dark");

  if (document.body.classList.contains("dark")) {
    localStorage.setItem("theme", "dark");
  } else {
    localStorage.setItem("theme", "light");
  }
});

    let chartInstance = null;

    if (typeof Chart !== "undefined") {
      const ctx = document.getElementById("pie-chart").getContext("2d");

      chartInstance = new Chart(ctx, {
        type: "pie",
        data: {
          labels: CATEGORIES,
          datasets: [
            {
              data: [0, 0, 0],
              backgroundColor: [
                CHART_COLORS.Food,
                CHART_COLORS.Transport,
                CHART_COLORS.Fun,
              ],
              hoverOffset: 4,
            },
          ],
        },
      });
    } else {
      // Chart.js CDN failed to load — hide canvas and show error message
      const canvas = document.getElementById("pie-chart");
      const chartError = document.getElementById("chart-error");
      if (canvas) canvas.style.display = "none";
      if (chartError) chartError.style.display = "block";
    }

    RendererInit(chartInstance);

    initState();
    RendererRender(getTransactions());

    document
      .getElementById("expense-form")
      .addEventListener("submit", function (e) {
        e.preventDefault();

        const name = document.getElementById("item-name").value;
        const amount = document.getElementById("amount").value;
        const category = document.getElementById("category").value;

        const result = validate(name, amount, category);

        if (!result.valid) {
          showErrors(result.errors);
          return;
        }

        clearErrors();

        addTransaction({
          id: generateId(),
          name: name.trim(),
          amount: parseFloat(amount),
          category,
          timestamp: Date.now(),
        });

        RendererRender(getTransactions());
        e.target.reset();
      });

    document
      .getElementById("transaction-list")
      .addEventListener("click", function (e) {
        const btn = e.target.closest("[data-delete-id]");
        if (!btn) return;

        deleteTransaction(btn.dataset.deleteId);
        RendererRender(getTransactions());
      });
  });
})();