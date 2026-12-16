const STORAGE_KEY = "expense-tracker:transactions";


function loadTransactions() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === null) return [];
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        return [];
    }
}

function saveTransactions(list) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (error) {
        console.error("Could not save transactions:", error);
    }
}

function createTransaction({ type, title, amount, category, date }) {
    return {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        type,
        title: title.trim(),
        amount: Number(amount),
        category,
        date
    };
}

const rupee = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

function formatMoney(value) {
    return rupee.format(value);
}

let transactions = loadTransactions();

const balanceEl = document.getElementById("balance");
const incomeEl = document.getElementById("income");
const expenseEl = document.getElementById("expense");

const round = (n) => Math.round(n * 100) / 100;

function calculateTotals(list) {
    let income = 0;
    let expense = 0;

    for (const item of list) {
        if (item.type === "income") {
            income += item.amount;
        } else {
            expense += item.amount;
        }
    }

    return {
        income: round(income),
        expense: round(expense),
        balance: round(income - expense)
    };
}

function renderSummary() {
    const totals = calculateTotals(transactions);

    incomeEl.textContent = formatMoney(totals.income);
    expenseEl.textContent = formatMoney(totals.expense);
    balanceEl.textContent = formatMoney(totals.balance);

    balanceEl.classList.toggle("expense", totals.balance < 0);
}

function render() {
    renderSummary();
    renderCategories();
    renderBudgets();
    renderChart();
    renderTransactions();
}


const bodyEl = document.getElementById("transaction-body");
const emptyEl = document.getElementById("empty-state");
const tabEls = document.querySelectorAll(".tab");
const categoryFilterEl = document.getElementById("category-filter");

let activeType = "all";
let activeCategory = "all";

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

function formatDate(isoDate) {
    return dateFormat.format(new Date(isoDate + "T00:00:00"));
}

function getVisibleTransactions() {
    return transactions
        .filter((t) => activeType === "all" || t.type === activeType)
        .filter((t) => activeCategory === "all" || t.category === activeCategory)
        .sort((a, b) => b.date.localeCompare(a.date));
}

function createCell(text, className) {
    const td = document.createElement("td");
    td.textContent = text;
    if (className) td.className = className;
    return td;
}

function createRow(item) {
    const tr = document.createElement("tr");
    const sign = item.type === "income" ? "+" : "-";

    tr.append(
        createCell(item.title),
        createCell(item.category),
        createCell(formatDate(item.date)),
        createCell(sign + formatMoney(item.amount), "amount " + item.type)
    );

    const actionCell = document.createElement("td");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "delete-btn";
    button.dataset.id = item.id;
    button.textContent = "✕";
    button.setAttribute("aria-label", "Delete " + item.title);
    actionCell.append(button);
    tr.append(actionCell);

    return tr;
}

function renderTransactions() {
    const visible = getVisibleTransactions();
    bodyEl.replaceChildren(...visible.map(createRow));

    emptyEl.hidden = visible.length > 0;
    emptyEl.textContent =
        transactions.length === 0
            ? "No transactions yet. Add your first one."
            : "No transactions match this filter.";
}

tabEls.forEach((tab) => {
    tab.addEventListener("click", () => {
        activeType = tab.dataset.filter;
        tabEls.forEach((t) => t.setAttribute("aria-pressed", String(t === tab)));
        renderTransactions();
    });
});

categoryFilterEl.addEventListener("change", () => {
    activeCategory = categoryFilterEl.value;
    renderTransactions();
});

bodyEl.addEventListener("click", (event) => {
    const button = event.target.closest(".delete-btn");
    if (!button) return;

    transactions = transactions.filter((t) => t.id !== button.dataset.id);
    saveTransactions(transactions);
    render();
});

const modalEl = document.getElementById("transaction-modal");
const formEl = document.getElementById("transaction-form");
const openBtn = document.getElementById("open-modal");
const closeBtn = document.getElementById("close-modal");

function todayISO() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
}

openBtn.addEventListener("click", () => {
    formEl.reset();
    formEl.elements.date.value = todayISO();
    modalEl.showModal();
});

closeBtn.addEventListener("click", () => {
    modalEl.close();
});

modalEl.addEventListener("click", (event) => {
    if (event.target === modalEl) modalEl.close();
});

formEl.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(formEl));

    if (data.title.trim() === "") {
        formEl.elements.title.value = "";
        formEl.reportValidity();
        return;
    }


    transactions.push(createTransaction(data));
    saveTransactions(transactions);
    render();
    modalEl.close();
});

const CATEGORIES = ["Food", "Travel", "Study", "Fun", "Other"];
    const MONTHLY_BUDGET = 15000;
    const CATEGORY_BUDGETS = { Food: 5000, Travel: 3000, Study: 3500, Fun: 2000, Other: 1500 };

    const monthName = new Intl.DateTimeFormat("en-IN", { month: "long" }).format(new Date());
    const monthShort = new Intl.DateTimeFormat("en-IN", { month: "short" });

    const sum = (values) => round(values.reduce((total, value) => total + value, 0));

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function monthKey(isoDate) {
        return isoDate.slice(0, 7);
    }

    function currentMonth() {
        return monthKey(todayISO());
    }

    function getMonthExpenses(month) {
        return transactions.filter((t) => t.type === "expense" && monthKey(t.date) === month);
    }

    function totalsByCategory(list) {
        const totals = {};
        for (const name of CATEGORIES) totals[name] = 0;
        for (const item of list) totals[item.category] = (totals[item.category] || 0) + item.amount;
        for (const name of CATEGORIES) totals[name] = round(totals[name]);
        return totals;
    }

    function budgetStatus(spent, budget) {
        const ratio = budget > 0 ? spent / budget : 0;
        if (ratio > 1) return "over";
        if (ratio >= 0.8) return "warn";
        return "ok";
    }

    function lastMonths(count) {
        const now = new Date();
        const months = [];
        for (let i = count - 1; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
            months.push({ key, label: monthShort.format(date) });
        }
        return months;
    }

    const categoryListEl = document.getElementById("category-list");
    const categoryTotalEl = document.getElementById("category-total");
    const budgetMonthEl = document.getElementById("budget-month");
    const budgetSpentEl = document.getElementById("budget-spent");
    const budgetLimitEl = document.getElementById("budget-limit");
    const budgetBarEl = document.getElementById("budget-bar");
    const budgetFillEl = document.getElementById("budget-fill");
    const budgetUsedEl = document.getElementById("budget-used");
    const budgetLeftEl = document.getElementById("budget-left");
    const categoryBudgetsEl = document.getElementById("category-budgets");
    const categoryBudgetMonthEl = document.getElementById("cat-budget-month");
    const chartEl = document.getElementById("month-chart");
    const chartMetaEl = document.getElementById("chart-meta");

    function renderCategories() {
        const spent = totalsByCategory(getMonthExpenses(currentMonth()));
        const values = Object.values(spent);
        const max = Math.max(...values, 0);

        categoryTotalEl.textContent = formatMoney(sum(values)) + " total";

        categoryListEl.replaceChildren(
            ...CATEGORIES.map((name) => {
                const fill = el("div", "bar-fill");
                fill.style.width = (max > 0 ? (spent[name] / max) * 100 : 0) + "%";

                const track = el("div", "bar-track");
                track.append(fill);

                const row = el("li", "bar-row");
                row.append(el("span", null, name), track, el("span", "bar-amount", formatMoney(spent[name])));
                return row;
            })
        );
    }

    function renderBudgets() {
        const byCategory = totalsByCategory(getMonthExpenses(currentMonth()));
        const spent = sum(Object.values(byCategory));
        const percent = Math.min(100, (spent / MONTHLY_BUDGET) * 100);

        budgetMonthEl.textContent = monthName;
        categoryBudgetMonthEl.textContent = monthName;
        budgetSpentEl.textContent = formatMoney(spent);
        budgetLimitEl.textContent = "of " + formatMoney(MONTHLY_BUDGET) + " used";
        budgetFillEl.style.width = percent + "%";
        budgetFillEl.className = "bar-fill " + budgetStatus(spent, MONTHLY_BUDGET);
        budgetBarEl.setAttribute("aria-valuenow", String(Math.round(percent)));
        budgetUsedEl.textContent = Math.round((spent / MONTHLY_BUDGET) * 100) + "% used";
        budgetLeftEl.textContent =
            spent > MONTHLY_BUDGET
                ? formatMoney(round(spent - MONTHLY_BUDGET)) + " over"
                : formatMoney(round(MONTHLY_BUDGET - spent)) + " left";

        categoryBudgetsEl.replaceChildren(
            ...CATEGORIES.map((name) => {
                const budget = CATEGORY_BUDGETS[name];
                const used = byCategory[name];
                const status = budgetStatus(used, budget);

                const head = el("div", "budget-head");
                head.append(el("span", null, name), el("span", "meta", `${formatMoney(used)} of ${formatMoney(budget)}`));

                const fill = el("div", "bar-fill " + status);
                fill.style.width = Math.min(100, (used / budget) * 100) + "%";
                const track = el("div", "bar-track");
                track.append(fill);

                const noteText =
                    used > budget
                        ? formatMoney(round(used - budget)) + " over budget"
                        : formatMoney(round(budget - used)) + " left";
                const note = el("p", status === "over" ? "note over" : "note", noteText);

                const row = el("li", "budget-row");
                row.append(head, track, note);
                return row;
            })
        );
    }

    function renderChart() {
        const months = lastMonths(6);
        const totals = months.map((m) => sum(getMonthExpenses(m.key).map((t) => t.amount)));
        const max = Math.max(...totals, 0);

        chartMetaEl.textContent = "Last 6 months · avg " + formatMoney(round(sum(totals) / months.length));

        chartEl.replaceChildren(
            ...months.map((m, i) => {
                const bar = el("div", i === months.length - 1 ? "chart-bar current" : "chart-bar");
                bar.style.height = (max > 0 ? (totals[i] / max) * 100 : 0) + "%";
                bar.title = `${m.label}: ${formatMoney(totals[i])}`;

                const plot = el("div", "chart-plot");
                plot.append(bar);

                const col = el("div", "chart-col");
                col.append(plot, el("span", "chart-label", m.label));
                return col;
            })
        );

        chartEl.setAttribute(
            "aria-label",
            "Spending over the last 6 months: " + months.map((m, i) => `${m.label} ${formatMoney(totals[i])}`).join(", ")
        );
    }

    const THEME_KEY = "expense-tracker:theme";
    const themeBtn = document.getElementById("theme");

    function getInitialTheme() {
        try {
            const saved = localStorage.getItem(THEME_KEY);
            if (saved === "light" || saved === "dark") return saved;
        } catch (error) { }
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }

    function applyTheme(theme) {
        const isDark = theme === "dark";
        document.documentElement.dataset.theme = theme;
        themeBtn.textContent = isDark ? "☀" : "☾";
        themeBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    }

    themeBtn.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        applyTheme(next);
        try {
            localStorage.setItem(THEME_KEY, next);
        } catch (error) { }
    });

    applyTheme(getInitialTheme());

    render()