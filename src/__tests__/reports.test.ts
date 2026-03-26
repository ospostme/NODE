// reports.test.ts

import { describe, expect, it } from "vitest";
import { TransactionType } from "../models.js";
import type { Transaction } from "../models.js";
import { ReportGenerator, net } from "../reports.js";

// ── Fixtures ───────────────────────────────────────────────────────────────────

function makeIncome(amount: number, year: number, month: number, day: number): Transaction {
  return { id: 1, amount, category: "Salary", type: TransactionType.Income,
           description: "income", year, month, day };
}

function makeExpense(amount: number, year: number, month: number, day: number): Transaction {
  return { id: 2, amount, category: "Food", type: TransactionType.Expense,
           description: "expense", year, month, day };
}

describe("ReportGenerator.monthlySummary", () => {
  const transactions: Transaction[] = [
    makeIncome(500, 2025, 1, 10),   // January — should appear
    makeExpense(100, 2025, 1, 15),  // January — should appear
    makeExpense(200, 2025, 2, 5),   // February — should NOT appear
  ];

  // 🐛 BUG #4 — FAILS
  //
  // Expected: January income=500, expenses=100
  // Actual:   income=0, expenses=0
  //           Reason: filter is `t.year === month` (2025 === 1) — always false

  it("includes only transactions from the correct month", () => {
    const rg = new ReportGenerator(transactions);
    const jan = rg.monthlySummary(2025, 1);
    expect(jan.income).toBe(500);   // BUG #4: returns 0
    expect(jan.expenses).toBe(100); // BUG #4: returns 0
  });

  it("excludes transactions from other months", () => {
    const rg = new ReportGenerator(transactions);
    const feb = rg.monthlySummary(2025, 2);
    expect(feb.income).toBe(0);
    expect(feb.expenses).toBe(200); // BUG #4: also returns 0
  });

  it("returns zeros for a month with no transactions", () => {
    const rg = new ReportGenerator(transactions);
    const mar = rg.monthlySummary(2025, 3);
    expect(mar.income).toBe(0);
    expect(mar.expenses).toBe(0);
  });

  it("returns zeros for empty transaction list", () => {
    const rg = new ReportGenerator([]);
    const s = rg.monthlySummary(2025, 1);
    expect(s.income).toBe(0);
    expect(s.expenses).toBe(0);
  });
});

describe("net()", () => {
  it("returns income minus expenses", () => {
    const rg = new ReportGenerator([]);
    const s = rg.monthlySummary(2025, 1);
    // Override with fixed values to test net() independently
    expect(net({ year: 2025, month: 1, income: 1000, expenses: 400 })).toBe(600);
  });
});

describe("ReportGenerator.byCategory", () => {
  it("returns only transactions for the given category", () => {
    const txs: Transaction[] = [makeIncome(500, 2025, 1, 1), makeExpense(100, 2025, 1, 2)];
    const rg = new ReportGenerator(txs);
    const food = rg.byCategory("Food");
    expect(food).toHaveLength(1);
    expect(food[0].amount).toBe(100);
  });
});

describe("ReportGenerator.aboveAmount", () => {
  it("returns transactions above the threshold", () => {
    const txs: Transaction[] = [
      makeIncome(50, 2025, 1, 1),
      makeIncome(500, 2025, 1, 2),
      makeExpense(200, 2025, 1, 3),
    ];
    const rg = new ReportGenerator(txs);
    expect(rg.aboveAmount(100)).toHaveLength(2);
  });
});
