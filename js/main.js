(function () {
  'use strict';

  // ============================================================
  // Formatter
  // ============================================================

  const Formatter = {
    /**
     * Formats a numeric amount as Indonesian Rupiah currency string.
     *
     * @param {number} amount - The numeric value to format.
     * @returns {string} The formatted currency string, e.g. "Rp 50.000".
     */
    formatRupiah(amount) {
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount);
    },
  };

  // ============================================================
  // Validator
  // ============================================================

  const Validator = {
    /**
     * Validates a transaction item name.
     * The name must contain at least one non-whitespace character and be
     * no longer than 100 characters.
     *
     * @param {string} value - The raw input value to validate.
     * @returns {{ valid: boolean, error: string | null }} Validation result.
     */
    validateName(value) {
      if (typeof value !== 'string' || value.trim().length === 0) {
        return { valid: false, error: 'Item name is required.' };
      }
      if (value.length > 100) {
        return { valid: false, error: 'Item name must be 100 characters or fewer.' };
      }
      return { valid: true, error: null };
    },

    /**
     * Validates a transaction amount.
     * The value must be numeric and in the range 0.01 to 999,999,999.99 (inclusive).
     *
     * @param {string} value - The raw input value to validate.
     * @returns {{ valid: boolean, error: string | null }} Validation result.
     */
    validateAmount(value) {
      const num = parseFloat(value);
      if (value === '' || value === null || value === undefined || isNaN(num)) {
        return { valid: false, error: 'Amount must be a positive number up to 999,999,999.99.' };
      }
      if (num < 0.01 || num > 999999999.99) {
        return { valid: false, error: 'Amount must be a positive number up to 999,999,999.99.' };
      }
      return { valid: true, error: null };
    },

    /**
     * Validates a transaction category.
     * Only "Food", "Transport", and "Fun" are accepted.
     *
     * @param {string} value - The raw input value to validate.
     * @returns {{ valid: boolean, error: string | null }} Validation result.
     */
    validateCategory(value) {
      const allowed = ['Food', 'Transport', 'Fun'];
      if (!allowed.includes(value)) {
        return { valid: false, error: 'Category must be Food, Transport, or Fun.' };
      }
      return { valid: true, error: null };
    },

    /**
     * Validates a budget limit value.
     * The value must be numeric and in the range 0.01 to 999,999,999.99 (inclusive).
     *
     * @param {string} value - The raw input value to validate.
     * @returns {{ valid: boolean, error: string | null }} Validation result.
     */
    validateBudget(value) {
      const num = parseFloat(value);
      if (value === '' || value === null || value === undefined || isNaN(num)) {
        return { valid: false, error: 'Budget limit must be a positive number up to 999,999,999.99.' };
      }
      if (num < 0.01 || num > 999999999.99) {
        return { valid: false, error: 'Budget limit must be a positive number up to 999,999,999.99.' };
      }
      return { valid: true, error: null };
    },
  };

  // ============================================================
  // StorageManager
  // ============================================================

  const StorageManager = {
    /**
     * Reads the transaction list from localStorage.
     *
     * Parses the JSON stored under the key "transactions" and validates that
     * it is an array. If the key is absent, the value is not valid JSON, or
     * the parsed value is not an array, the corrupt/missing entry is removed
     * and an empty array is returned so the app always starts in a clean state.
     *
     * @returns {Array<Object>} The stored transaction array, or [] on any error.
     */
    load() {
      try {
        const raw = localStorage.getItem('transactions');
        if (raw === null) {
          return [];
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          localStorage.removeItem('transactions');
          return [];
        }
        return parsed;
      } catch (err) {
        // Covers JSON.parse failures and SecurityError on localStorage access
        try {
          localStorage.removeItem('transactions');
        } catch (_) {
          // Ignore removal error — localStorage may be completely inaccessible
        }
        return [];
      }
    },

    /**
     * Serialises the transaction array to JSON and persists it to localStorage
     * under the key "transactions".
     *
     * Wraps the write in a try/catch so that QuotaExceededError or
     * SecurityError (e.g. in private-browsing modes that block storage) are
     * caught and logged rather than crashing the application. The in-memory
     * state remains valid even if the write fails.
     *
     * @param {Array<Object>} transactions - The current transaction array to persist.
     * @returns {void}
     */
    save(transactions) {
      try {
        localStorage.setItem('transactions', JSON.stringify(transactions));
      } catch (err) {
        if (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
          console.error('StorageManager.save: localStorage quota exceeded.', err);
        } else if (err.name === 'SecurityError') {
          console.error('StorageManager.save: localStorage access denied (SecurityError).', err);
        } else {
          console.error('StorageManager.save: unexpected error writing to localStorage.', err);
        }
      }
    },

    /**
     * Reads the persisted theme preference from localStorage.
     *
     * @returns {string|null} "light", "dark", or null if not set / inaccessible.
     */
    loadTheme() {
      try {
        return localStorage.getItem('theme');
      } catch (_) {
        return null;
      }
    },

    /**
     * Persists the active theme string to localStorage.
     *
     * @param {string} theme - Either "light" or "dark".
     * @returns {void}
     */
    saveTheme(theme) {
      try {
        localStorage.setItem('theme', theme);
      } catch (err) {
        console.error('StorageManager.saveTheme: could not write theme to localStorage.', err);
      }
    },

    /**
     * Reads and validates the stored budget limit from localStorage.
     *
     * Parses the numeric string stored under "budgetLimit", runs it through
     * Validator.validateBudget, and returns the parsed float on success.
     * Returns null and removes the key if the value is missing, non-numeric,
     * or outside the allowed range.
     *
     * @returns {number|null} The stored budget limit, or null if absent / invalid.
     */
    loadBudget() {
      try {
        const raw = localStorage.getItem('budgetLimit');
        if (raw === null) {
          return null;
        }
        const result = Validator.validateBudget(raw);
        if (!result.valid) {
          localStorage.removeItem('budgetLimit');
          return null;
        }
        return parseFloat(raw);
      } catch (_) {
        return null;
      }
    },

    /**
     * Persists the budget limit to localStorage as a numeric string.
     *
     * @param {number} limit - The validated budget limit value to store.
     * @returns {void}
     */
    saveBudget(limit) {
      try {
        localStorage.setItem('budgetLimit', limit.toString());
      } catch (err) {
        console.error('StorageManager.saveBudget: could not write budgetLimit to localStorage.', err);
      }
    },
  };

  // ============================================================
  // ChartManager
  // ============================================================

  /** Fixed colour mapping for each spending category and the empty-state placeholder. */
  const CATEGORY_COLORS = {
    Food:      '#4caf50',
    Transport: '#2196f3',
    Fun:       '#ff9800',
    'No Data': '#bdbdbd',
  };

  /** Holds the Chart.js instance once initialised; null until `ChartManager.init` runs. */
  let chartInstance = null;

  const ChartManager = {
    /**
     * Creates and stores a Chart.js Pie instance on the given canvas element.
     * Exits silently if Chart.js is not loaded or the canvas element is missing.
     *
     * @param {string} canvasId - The `id` attribute of the target `<canvas>` element.
     * @returns {void}
     */
    init(canvasId) {
      if (typeof Chart === 'undefined') {
        console.error('ChartManager.init: Chart.js is not loaded.');
        return;
      }

      const canvas = document.getElementById(canvasId);
      if (!canvas) {
        console.error(`ChartManager.init: canvas element #${canvasId} not found.`);
        return;
      }

      const ctx = canvas.getContext('2d');

      chartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
          labels: [],
          datasets: [
            {
              data: [],
              backgroundColor: [],
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: {
              display: true,
              position: 'bottom',
            },
          },
        },
      });
    },

    /**
     * Recomputes per-category totals from the transaction array and updates
     * the chart in-place. Renders a single grey "No Data" segment when
     * there are no transactions or all category totals are zero.
     *
     * @param {Array<Object>} transactions - The current in-memory transaction array.
     * @returns {void}
     */
    update(transactions) {
      if (!chartInstance) return;

      // Compute per-category totals
      const totals = { Food: 0, Transport: 0, Fun: 0 };
      transactions.forEach((t) => {
        if (totals[t.category] !== undefined) {
          totals[t.category] += t.amount;
        }
      });

      const allZero = Object.values(totals).every((v) => v === 0);

      let labels, data, backgroundColor;

      if (allZero) {
        labels          = ['No Data'];
        data            = [1];
        backgroundColor = [CATEGORY_COLORS['No Data']];
      } else {
        // Keep only categories with a non-zero total
        const activeCategories = Object.keys(totals).filter((cat) => totals[cat] > 0);
        labels          = activeCategories;
        data            = activeCategories.map((cat) => totals[cat]);
        backgroundColor = activeCategories.map((cat) => CATEGORY_COLORS[cat]);
      }

      chartInstance.data.labels                        = labels;
      chartInstance.data.datasets[0].data              = data;
      chartInstance.data.datasets[0].backgroundColor   = backgroundColor;

      chartInstance.update();
    },
  };

  // ============================================================
  // State (module-scoped)
  // ============================================================

  /**
   * @typedef {Object} AppState
   * @property {Array<Object>} transactions - In-memory source of truth for all transactions.
   * @property {string}        sortOrder    - "default" | "amount-asc" | "amount-desc" | "category-az"
   * @property {number|null}   budgetLimit  - User-defined numeric limit, or null if unset.
   * @property {string}        theme        - "light" | "dark"
   */
  const state = {
    transactions: [],
    sortOrder: 'default',
    budgetLimit: null,
    theme: 'light',
  };

  // ============================================================
  // Render functions
  // ============================================================

  /**
   * Computes the sum of all transaction amounts, formats it as Indonesian Rupiah,
   * and updates the #total-display element. Also applies or removes the
   * `budget-exceeded` warning class based on the current budget limit.
   *
   * @param {Array<Object>} transactions - The current in-memory transaction array.
   * @returns {void}
   */
  function renderTotal(transactions) {
    const total = transactions.reduce((sum, t) => sum + t.amount, 0);
    const totalDisplay = document.querySelector('#total-display');
    if (!totalDisplay) return;

    totalDisplay.textContent = Formatter.formatRupiah(total);

    if (state.budgetLimit !== null && total > state.budgetLimit) {
      totalDisplay.classList.add('budget-exceeded');
    } else {
      totalDisplay.classList.remove('budget-exceeded');
    }
  }

  /**
   * Sorts a shallow copy of the transactions array using the current
   * `state.sortOrder`, then clears and rebuilds the #transaction-list DOM.
   * Renders an empty-state item when the array is empty.
   *
   * @param {Array<Object>} transactions - The current in-memory transaction array.
   * @returns {void}
   */
  function renderList(transactions) {
    const listEl = document.querySelector('#transaction-list');
    if (!listEl) return;

    // Sort on a shallow copy — never mutate the original array
    const sorted = [...transactions].sort((a, b) => {
      if (state.sortOrder === 'amount-asc') {
        return a.amount - b.amount || a.createdAt - b.createdAt;
      }
      if (state.sortOrder === 'amount-desc') {
        return b.amount - a.amount || a.createdAt - b.createdAt;
      }
      if (state.sortOrder === 'category-az') {
        return a.category.localeCompare(b.category) || a.createdAt - b.createdAt;
      }
      // default: insertion order by createdAt
      return a.createdAt - b.createdAt;
    });

    // Clear existing content
    listEl.innerHTML = '';

    if (sorted.length === 0) {
      const emptyItem = document.createElement('li');
      emptyItem.className = 'empty-state';
      emptyItem.innerHTML =
        '<span class="empty-icon" aria-hidden="true">📭</span>' +
        '<span class="empty-message">No transactions recorded yet.</span>';
      listEl.appendChild(emptyItem);
      return;
    }

    sorted.forEach((transaction) => {
      // Truncate name at 50 chars with ellipsis
      const displayName =
        transaction.name.length > 50
          ? transaction.name.slice(0, 50) + '…'
          : transaction.name;

      const li = document.createElement('li');
      li.className = 'transaction-item';

      const nameEl = document.createElement('span');
      nameEl.className = 'item-name';
      nameEl.textContent = displayName;

      const amountEl = document.createElement('span');
      amountEl.className = 'item-amount';
      amountEl.textContent = Formatter.formatRupiah(transaction.amount);

      const categoryEl = document.createElement('span');
      categoryEl.className = 'item-category';
      categoryEl.dataset.category = transaction.category;
      categoryEl.textContent = transaction.category;

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-btn';
      deleteBtn.dataset.deleteId = transaction.id;
      deleteBtn.setAttribute('aria-label', `Delete transaction: ${transaction.name}`);
      deleteBtn.textContent = '✕';

      li.appendChild(nameEl);
      li.appendChild(amountEl);
      li.appendChild(categoryEl);
      li.appendChild(deleteBtn);

      listEl.appendChild(li);
    });
  }

  /**
   * Displays an inline validation error for a specific form field.
   * Sets the text of the matching `#${fieldId}-error` span and marks
   * the corresponding input/select as invalid with the `is-invalid` class.
   *
   * @param {string} fieldId - The `id` of the input/select element.
   * @param {string} msg     - The error message to display.
   * @returns {void}
   */
  function showFieldError(fieldId, msg) {
    const errorSpan = document.querySelector(`#${fieldId}-error`);
    if (errorSpan) {
      errorSpan.textContent = msg;
    }

    const field = document.querySelector(`#${fieldId}`);
    if (field) {
      field.classList.add('is-invalid');
    }
  }

  /**
   * Clears all inline validation errors from the transaction form.
   * Empties the text of every `.field-error` span inside `#transaction-form`
   * and removes the `is-invalid` class from every element that has it inside
   * the form, so that the budget error span outside the form is not affected.
   *
   * @returns {void}
   */
  function clearFieldErrors() {
    const form = document.querySelector('#transaction-form');
    const scope = form || document;

    scope.querySelectorAll('.field-error').forEach((span) => {
      span.textContent = '';
    });

    scope.querySelectorAll('.is-invalid').forEach((el) => {
      el.classList.remove('is-invalid');
    });
  }

  /**
   * Delegates chart rendering to ChartManager.
   *
   * @param {Array<Object>} transactions - The current in-memory transaction array.
   * @returns {void}
   */
  function renderChart(transactions) {
    ChartManager.update(transactions);
  }

  /**
   * Re-renders all UI components from the current transaction array.
   * Calls `renderList`, `renderTotal`, and `renderChart` in sequence.
   *
   * @param {Array<Object>} transactions - The current in-memory transaction array.
   * @returns {void}
   */
  function renderAll(transactions) {
    renderList(transactions);
    renderTotal(transactions);
    renderChart(transactions);
  }

  // ============================================================
  // Bootstrap
  // ============================================================

  /**
   * Initialises the application:
   *  1. Loads persisted transactions from localStorage into state.
   *  2. Loads persisted theme and budget limit.
   *  3. Renders the full UI from the loaded state.
   *  4. Attaches all event listeners.
   *
   * @returns {void}
   */
  function init() {
    // --- Load persisted data ---
    state.transactions = StorageManager.load();
    state.budgetLimit = StorageManager.loadBudget();

    // --- Apply persisted theme (task 6.1) ---
    const storedTheme = StorageManager.loadTheme();
    if (storedTheme === 'dark' || storedTheme === 'light') {
      state.theme = storedTheme;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      state.theme = 'dark';
    }
    document.documentElement.classList.remove('light-theme', 'dark-theme');
    document.documentElement.classList.add(state.theme === 'dark' ? 'dark-theme' : 'light-theme');

    // Sync toggle button label/text to the resolved theme (covers stored dark + OS dark fallback)
    const toggleBtn = document.querySelector('#theme-toggle');
    if (toggleBtn) {
      if (state.theme === 'dark') {
        toggleBtn.setAttribute('aria-label', 'Switch to light theme');
        toggleBtn.textContent = '☀ Light Mode';
      } else {
        toggleBtn.setAttribute('aria-label', 'Switch to dark theme');
        toggleBtn.textContent = '🌙 Dark Mode';
      }
    }

    // --- Initialise chart ---
    ChartManager.init('spending-chart');

    // --- Initial render ---
    renderAll(state.transactions);

    // --- Event listeners (handlers implemented in tasks 4.4, 6.2, 7.1, 8.2) ---

    // Task 4.4: form submit — validate → add transaction → save → renderAll
    const form = document.querySelector('#transaction-form');
    if (form) {
      form.addEventListener('submit', handleFormSubmit);
    }

    // Task 4.4: delegated delete click on the transaction list
    const list = document.querySelector('#transaction-list');
    if (list) {
      list.addEventListener('click', handleListClick);
    }

    // Task 6.2: theme toggle
    const themeToggle = document.querySelector('#theme-toggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', handleThemeToggle);
    }

    // Task 7.1: sort-select change
    const sortSelect = document.querySelector('#sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', handleSortChange);
    }

    // Task 8.2: set-budget button click
    const setBudgetBtn = document.querySelector('#set-budget-btn');
    if (setBudgetBtn) {
      setBudgetBtn.addEventListener('click', handleSetBudget);
    }
  }

  // Stub handlers — implementations added in tasks 4.4, 6.2, 7.1, 8.2
  // These stubs prevent ReferenceErrors when init() runs before the real
  // implementations are in place.

  /**
   * Handles Transaction_Form submission: validates inputs, builds a Transaction,
   * persists it, and re-renders the UI.
   *
   * @param {Event} e - The form submit event.
   * @returns {void}
   */
  function handleFormSubmit(e) {
    e.preventDefault();
    clearFieldErrors();

    const nameValue     = document.querySelector('#item-name').value;
    const amountValue   = document.querySelector('#amount').value;
    const categoryValue = document.querySelector('#category').value;

    const nameResult     = Validator.validateName(nameValue);
    const amountResult   = Validator.validateAmount(amountValue);
    const categoryResult = Validator.validateCategory(categoryValue);

    let hasError = false;

    if (!nameResult.valid) {
      showFieldError('item-name', nameResult.error);
      hasError = true;
    }
    if (!amountResult.valid) {
      showFieldError('amount', amountResult.error);
      hasError = true;
    }
    if (!categoryResult.valid) {
      showFieldError('category', categoryResult.error);
      hasError = true;
    }

    if (hasError) return;

    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : Date.now().toString();

    /** @type {import('./main.js').Transaction} */
    const transaction = {
      id,
      name:      nameValue.trim(),
      amount:    parseFloat(amountValue),
      category:  categoryValue,
      createdAt: Date.now(),
    };

    state.transactions.push(transaction);
    StorageManager.save(state.transactions);
    renderAll(state.transactions);

    document.querySelector('#transaction-form').reset();
  }

  /**
   * Handles delegated click events on the transaction list.
   * Identifies delete-button clicks via `data-delete-id` and removes the
   * matching transaction from state.
   *
   * @param {Event} event - The click event.
   * @returns {void}
   */
  function handleListClick(event) {
    const deleteId = event.target.dataset.deleteId;
    if (!deleteId) return;

    state.transactions = state.transactions.filter((t) => t.id !== deleteId);
    StorageManager.save(state.transactions);
    renderAll(state.transactions);
  }

  /**
   * Handles the theme toggle button click.
   * Switches between 'light' and 'dark' themes, updates the <html> class,
   * persists the preference, and refreshes the button's label and text.
   *
   * @returns {void}
   */
  function handleThemeToggle() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';

    document.documentElement.classList.remove('light-theme', 'dark-theme');
    document.documentElement.classList.add(state.theme === 'dark' ? 'dark-theme' : 'light-theme');

    StorageManager.saveTheme(state.theme);

    const toggleBtn = document.querySelector('#theme-toggle');
    if (toggleBtn) {
      if (state.theme === 'dark') {
        toggleBtn.setAttribute('aria-label', 'Switch to light theme');
        toggleBtn.textContent = '☀ Light Mode';
      } else {
        toggleBtn.setAttribute('aria-label', 'Switch to dark theme');
        toggleBtn.textContent = '🌙 Dark Mode';
      }
    }
  }

  /**
   * Handles changes to the sort-select control.
   * Updates `state.sortOrder` and re-renders the transaction list.
   *
   * @param {Event} e - The change event from `#sort-select`.
   * @returns {void}
   */
  function handleSortChange(e) {
    state.sortOrder = e.target.value;
    renderList(state.transactions);
  }

  /**
   * Handles the Set Budget button click.
   * Validates the budget input value, persists it on success, and triggers a
   * re-render of the Total_Display so the budget-exceeded warning updates.
   *
   * @returns {void}
   */
  function handleSetBudget() {
    clearFieldErrors();

    const budgetValue = document.querySelector('#budget-input').value;
    const result = Validator.validateBudget(budgetValue);

    if (!result.valid) {
      // #budget-input id doesn't match the #budget-error span via showFieldError's convention,
      // so target both elements directly.
      const errorSpan = document.querySelector('#budget-error');
      if (errorSpan) {
        errorSpan.textContent = result.error;
      }
      const inputEl = document.querySelector('#budget-input');
      if (inputEl) {
        inputEl.classList.add('is-invalid');
      }
      return;
    }

    state.budgetLimit = parseFloat(budgetValue);
    StorageManager.saveBudget(state.budgetLimit);
    renderTotal(state.transactions);
  }

  // ============================================================
  // Entry point
  // ============================================================

  document.addEventListener('DOMContentLoaded', init);

})();
