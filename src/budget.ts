// budget.ts — BudgetTracker: the core domain logic.
//
// BUG #2: getBalance() adds expenses instead of subtracting.
// incomeTotal + expenseTotal should be incomeTotal - expenseTotal.
//
// Debugging practice:
//   1. Run "balance deducts expenses" test — it FAILS.
//   2. Set breakpoint on the `return incomeTotal + expenseTotal` line with \b.
//   3. <leader>td → DAP launches; watch locals: incomeTotal=100, expenseTotal=30 → 130.
//   4. Fix: change `+` to `-`.
//
// BUG #3: isOverBudget() uses strict `>` instead of `>=`.
// Spending exactly equal to the limit should trigger over-budget.
//
// Debugging practice:
//   1. Run "over budget at exact limit" test — it FAILS.
//   2. Set breakpoint on `return spending > cat.budgetLimit` with \b.
//   3. Step through: spending === budgetLimit === 500 → `>` is false.
//   4. Fix: change `>` to `>=`.

import { BudgetError, Category, hasLimit, Transaction, TransactionType } from "./models.js";
import { validateAmount, validateCategoryName } from "./validators.js";

export class BudgetTracker {
  private readonly categories: Map<string, Category> = new Map();
  private readonly transactions: Transaction[] = [];
  private nextId = 1;

  // ── Category management ────────────────────────────────────────────────────

  addCategory(name: string, budgetLimit: number = 0): void {
    validateCategoryName(name);
    this.categories.set(name, { name, budgetLimit });
  }

  getCategory(name: string): Category | undefined {
    return this.categories.get(name);
  }

  getAllCategories(): Category[] {
    return Array.from(this.categories.values());
  }

  // ── Transaction recording ──────────────────────────────────────────────────

  addIncome(
    amount: number,
    category: string,
    description: string,
    year: number,
    month: number,
    day: number
  ): number {
    return this.addTransaction(TransactionType.Income, amount, category, description, year, month, day);
  }

  addExpense(
    amount: number,
    category: string,
    description: string,
    year: number,
    month: number,
    day: number
  ): number {
    return this.addTransaction(TransactionType.Expense, amount, category, description, year, month, day);
  }

  private addTransaction(
    type: TransactionType,
    amount: number,
    category: string,
    description: string,
    year: number,
    month: number,
    day: number
  ): number {
    validateAmount(amount);
    if (!this.categories.has(category)) {
      throw new BudgetError("CategoryNotFound", `Category '${category}' not found`);
    }
    const id = this.nextId++;
    this.transactions.push({ id, amount, category, type, description, year, month, day });
    return id;
  }

  // ── Totals ─────────────────────────────────────────────────────────────────

  incomeTotal(): number {
    return this.transactions
      .filter((t) => t.type === TransactionType.Income)
      .reduce((sum, t) => sum + t.amount, 0);
  }

  expenseTotal(): number {
    return this.transactions
      .filter((t) => t.type === TransactionType.Expense)
      .reduce((sum, t) => sum + t.amount, 0);
  }

  /**
   * Returns income minus expenses.
   * BUG #2: uses `+` instead of `-`. Fix: change the operator.
   */
  getBalance(): number {
    const incomeTotal = this.incomeTotal();
    const expenseTotal = this.expenseTotal();
    return incomeTotal + expenseTotal; // BUG #2: should be `-`
  }

  // ── Budget check ───────────────────────────────────────────────────────────

  spendingForCategory(categoryName: string): number {
    return this.transactions
      .filter((t) => t.category === categoryName && t.type === TransactionType.Expense)
      .reduce((sum, t) => sum + t.amount, 0);
  }

  /**
   * Returns true if spending in the category meets or exceeds its limit.
   * BUG #3: uses `>` instead of `>=`. Fix: change the comparison operator.
   */
  isOverBudget(categoryName: string): boolean {
    const cat = this.categories.get(categoryName);
    if (!cat) throw new BudgetError("CategoryNotFound", categoryName);
    if (!hasLimit(cat)) return false;
    const spending = this.spendingForCategory(categoryName);
    return spending > cat.budgetLimit; // BUG #3: should be `>=`
  }

  // ── Read access ────────────────────────────────────────────────────────────

  getTransactions(): readonly Transaction[] {
    return this.transactions;
  }
}
