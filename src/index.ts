// index.ts — public API re-exports and demo entry point.
// Run with: npm run dev

export { BudgetTracker } from "./budget.js";
export { BudgetError, TransactionType } from "./models.js";
export type { Category, MonthlySummary, Transaction } from "./models.js";
export { ReportGenerator, net } from "./reports.js";
export { validateAmount, validateCategoryName } from "./validators.js";
export type { MonthlySummary as ReportSummary } from "./reports.js";

// ── Demo (only runs via `npm run dev`, not during tests) ──────────────────────

import { BudgetTracker } from "./budget.js";
import { ReportGenerator, net } from "./reports.js";

const tracker = new BudgetTracker();

tracker.addCategory("Salary", 0);     // no limit
tracker.addCategory("Food", 500);     // $500/month cap
tracker.addCategory("Rent", 1500);    // $1500/month cap

tracker.addIncome(3000, "Salary", "Monthly salary", 2025, 1, 1);
tracker.addExpense(450, "Food", "Groceries", 2025, 1, 15);
tracker.addExpense(1500, "Rent", "January rent", 2025, 1, 1);

// BUG #2: prints wrong balance until fixed
console.log(`Balance:  $${tracker.getBalance().toFixed(2)}`);
console.log(`Income:   $${tracker.incomeTotal().toFixed(2)}`);
console.log(`Expenses: $${tracker.expenseTotal().toFixed(2)}`);

// BUG #3: at-limit shows false until fixed
for (const cat of tracker.getAllCategories()) {
  const status = tracker.isOverBudget(cat.name) ? "[OVER]" : "[OK]  ";
  console.log(`${status} ${cat.name.padEnd(10)} limit $${cat.budgetLimit}`);
}

// BUG #4: shows zero totals until fixed
const rg = new ReportGenerator(tracker.getTransactions());
const jan = rg.monthlySummary(2025, 1);
console.log(`\nJanuary 2025 — income $${jan.income}, expenses $${jan.expenses}, net $${net(jan)}`);
