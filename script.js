const STORAGE_KEY = "expense-tracker:transactions";

const sampleTransactions = [
  { id: "s1", type: "expense", title: "Canteen lunch",    amount: 180,   category: "Food",   date: "2026-12-12" },
  { id: "s2", type: "income",  title: "Part-time tutoring", amount: 2500, category: "Other",  date: "2026-12-11" },
  { id: "s3", type: "expense", title: "Monthly bus pass", amount: 900,   category: "Travel", date: "2026-12-10" },
  { id: "s4", type: "expense", title: "Textbook",         amount: 1250,  category: "Study",  date: "2026-12-09" },
  { id: "s5", type: "expense", title: "Movie night",      amount: 450,   category: "Fun",    date: "2026-12-08" },
  { id: "s6", type: "expense", title: "Printing",         amount: 220,   category: "Other",  date: "2026-12-06" },
  { id: "s7", type: "income",  title: "Stipend",          amount: 29500, category: "Other",  date: "2026-12-01" }
];

function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return sampleTransactions;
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
  maximumFractionDigits: 2
});

function formatMoney(value) {
  return rupee.format(value);
}

let transactions = localStorage();