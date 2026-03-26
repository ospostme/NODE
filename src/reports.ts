// reports.ts — ReportGenerator: produces summaries from transactions.
//
// BUG #4: monthlySummary() filters on `t.year === month` instead of
// `t.year === year && t.month === month`.
// The year check uses the month value — always false for real years (2025 !== 1).
//
// Debugging practice:
//   1. Run "monthly summary filters by month" test — it FAILS.
//   2. Set breakpoint on `if (t.year === month)` with \b.
//   3. <leader>td → DAP launches; inspect t.year (2025) vs month (1).
//   4. 2025 !== 1 → condition is always false → income and expenses stay 0.
//   5. Fix: change to `t.year === year && t.month === month`.

import { Transaction, TransactionType } from "./models.js";

export type MonthlySummary = {
  readonly year: number;
  readonly month: number;
  readonly income: number;
  readonly expenses: number;
};

export function net(summary: MonthlySummary): number {
  return summary.income - summary.expenses;
}

export class ReportGenerator {
  constructor(private readonly transactions: readonly Transaction[]) {}

  /**
   * Totals income and expenses for the given year and month.
   * BUG #4: filter uses `t.year === month` — fix to `t.year === year && t.month === month`.
   */
  monthlySummary(year: number, month: number): MonthlySummary {
    let income = 0;
    let expenses = 0;

    for (const t of this.transactions) {
      if (t.year === month) { // BUG #4: should be `t.year === year && t.month === month`
        if (t.type === TransactionType.Income) income += t.amount;
        else expenses += t.amount;
      }
    }

    return { year, month, income, expenses };
  }

  /** Returns all transactions in the given category. */
  byCategory(category: string): Transaction[] {
    return this.transactions.filter((t) => t.category === category);
  }

  /** Returns transactions with amount strictly greater than threshold. */
  aboveAmount(threshold: number): Transaction[] {
    return this.transactions.filter((t) => t.amount > threshold);
  }
}
