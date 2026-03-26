// budget.test.ts
//
// `beforeEach` runs before every `it` block in the same `describe`.
// Used here to give each test a fresh BudgetTracker (no shared state).

import { beforeEach, describe, expect, it } from "vitest";
import { BudgetError } from "../models.js";
import { BudgetTracker } from "../budget.js";

describe("BudgetTracker", () => {
  let tracker: BudgetTracker;

  beforeEach(() => {
    tracker = new BudgetTracker();
    tracker.addCategory("Food", 500); // limit $500
    tracker.addCategory("Misc", 0);   // no limit
  });

  // ── Category management ────────────────────────────────────────────────────

  it("stores a category after adding it", () => {
    const cat = tracker.getCategory("Food");
    expect(cat).toBeDefined();
    expect(cat?.budgetLimit).toBe(500);
  });

  it("throws when adding a category with an empty name", () => {
    expect(() => tracker.addCategory("")).toThrow(BudgetError);
  });

  // ── Income / expense recording ─────────────────────────────────────────────

  it("sums income correctly", () => {
    tracker.addIncome(100, "Food", "Salary", 2025, 1, 1);
    tracker.addIncome(50, "Food", "Bonus", 2025, 1, 2);
    expect(tracker.incomeTotal()).toBe(150);
  });

  it("sums expenses correctly", () => {
    tracker.addExpense(30, "Food", "Lunch", 2025, 1, 1);
    tracker.addExpense(20, "Food", "Coffee", 2025, 1, 2);
    expect(tracker.expenseTotal()).toBe(50);
  });

  it("throws when adding income to an unknown category", () => {
    expect(() => tracker.addIncome(100, "Unknown", "test", 2025, 1, 1)).toThrow(BudgetError);
  });

  it("throws when adding expense to an unknown category", () => {
    expect(() => tracker.addExpense(100, "Unknown", "test", 2025, 1, 1)).toThrow(BudgetError);
  });

  it("assigns sequential transaction IDs", () => {
    const id1 = tracker.addIncome(100, "Food", "a", 2025, 1, 1);
    const id2 = tracker.addExpense(50, "Food", "b", 2025, 1, 1);
    expect(id2).toBe(id1 + 1);
  });

  // ── Balance ────────────────────────────────────────────────────────────────

  it("returns zero balance when empty", () => {
    const empty = new BudgetTracker();
    expect(empty.getBalance()).toBe(0);
  });

  // 🐛 BUG #2 — FAILS
  //
  // Expected: 100 - 30 = 70
  // Actual:   100 + 30 = 130  (getBalance uses `+` instead of `-`)

  it("deducts expenses from income in the balance", () => {
    tracker.addIncome(100, "Food", "Salary", 2025, 1, 1);
    tracker.addExpense(30, "Food", "Lunch", 2025, 1, 1);
    expect(tracker.getBalance()).toBe(70); // BUG #2: returns 130
  });

  // ── isOverBudget ───────────────────────────────────────────────────────────

  it("returns false when spending is below the limit", () => {
    tracker.addExpense(400, "Food", "Shop", 2025, 1, 1);
    expect(tracker.isOverBudget("Food")).toBe(false);
  });

  it("returns false for a category with no limit", () => {
    tracker.addExpense(99999, "Misc", "Anything", 2025, 1, 1);
    expect(tracker.isOverBudget("Misc")).toBe(false);
  });

  it("returns true when spending exceeds the limit", () => {
    tracker.addExpense(600, "Food", "Shop", 2025, 1, 1);
    expect(tracker.isOverBudget("Food")).toBe(true);
  });

  // 🐛 BUG #3 — FAILS
  //
  // Expected: spending === limit (500 === 500) → true (over budget)
  // Actual:   false — `>` excludes equality, should be `>=`

  it("returns true when spending equals the exact limit", () => {
    tracker.addExpense(500, "Food", "Shop", 2025, 1, 1);
    expect(tracker.isOverBudget("Food")).toBe(true); // BUG #3: returns false
  });

  it("throws when checking budget for an unknown category", () => {
    expect(() => tracker.isOverBudget("Unknown")).toThrow(BudgetError);
  });

  it("only counts expenses (not income) toward category spending", () => {
    tracker.addIncome(1000, "Food", "Salary", 2025, 1, 1);
    tracker.addExpense(200, "Food", "Groceries", 2025, 1, 1);
    expect(tracker.spendingForCategory("Food")).toBe(200);
  });
});
