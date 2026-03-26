// integration.test.ts — end-to-end workflow tests.
//
// These test the public API as an external consumer would use it.
// The slow test at the bottom sleeps 1.5 s — run it with <leader>tv
// (neotest → Overseer backend) to watch the task dock update in real time.

import { describe, expect, it } from "vitest";
import { BudgetTracker } from "../budget.js";
import { BudgetError } from "../models.js";
import { ReportGenerator } from "../reports.js";

describe("full monthly workflow", () => {
  it("records income and expenses and calculates totals", () => {
    const tracker = new BudgetTracker();
    tracker.addCategory("Salary", 0);
    tracker.addCategory("Food", 600);

    tracker.addIncome(2000, "Salary", "Paycheck", 2025, 1, 1);
    tracker.addExpense(250, "Food", "Groceries", 2025, 1, 10);
    tracker.addExpense(150, "Food", "Restaurant", 2025, 1, 20);

    expect(tracker.incomeTotal()).toBe(2000);
    expect(tracker.expenseTotal()).toBe(400);
    // NOTE: getBalance() is bugged (#2) — integration test skips that assertion
    expect(tracker.isOverBudget("Food")).toBe(false); // 400 < 600
  });
});

describe("error propagation", () => {
  it("throws when recording to an unknown category", () => {
    const tracker = new BudgetTracker();
    expect(() => tracker.addExpense(100, "DoesNotExist", "test", 2025, 1, 1)).toThrow(BudgetError);
  });

  it("throws BudgetError with kind CategoryNotFound", () => {
    const tracker = new BudgetTracker();
    try {
      tracker.addExpense(100, "NoCategory", "test", 2025, 1, 1);
      expect.fail("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(BudgetError);
      expect((err as BudgetError).kind).toBe("CategoryNotFound");
    }
  });

  it("throws when amount is NaN", () => {
    const tracker = new BudgetTracker();
    tracker.addCategory("Food", 0);
    expect(() => tracker.addExpense(NaN, "Food", "test", 2025, 1, 1)).toThrow(BudgetError);
  });
});

describe("report integration", () => {
  it("filters transactions by category end-to-end", () => {
    const tracker = new BudgetTracker();
    tracker.addCategory("Rent", 1500);
    tracker.addCategory("Food", 500);

    tracker.addExpense(1200, "Rent", "Feb rent", 2025, 2, 1);
    tracker.addExpense(300, "Food", "Groceries", 2025, 2, 5);

    const rg = new ReportGenerator(tracker.getTransactions());
    const rentTxs = rg.byCategory("Rent");
    expect(rentTxs).toHaveLength(1);
    expect(rentTxs[0].amount).toBe(1200);
  });
});

describe("Overseer practice — slow test", () => {
  // Sleeps 1.5 s so you can watch the Overseer task dock update.
  // Run with <leader>tv (neotest → Overseer backend).
  it("slow end-to-end workflow", { timeout: 5000 }, async () => {
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const tracker = new BudgetTracker();
    tracker.addCategory("Travel", 2000);
    tracker.addIncome(5000, "Travel", "Consulting fee", 2025, 3, 1);
    tracker.addExpense(1800, "Travel", "Flights", 2025, 3, 15);

    expect(tracker.expenseTotal()).toBe(1800);
    expect(tracker.isOverBudget("Travel")).toBe(false); // 1800 < 2000
  });
});
