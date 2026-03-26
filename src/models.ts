// models.ts — shared domain types for the budget tracker.
//
// TypeScript note: `type` aliases define the shape of data.
// `enum` maps names to values (here: numbers 0 and 1).
// Both compile away entirely — the emitted JavaScript has no type annotations.

export enum TransactionType {
  Income = "income", // adds to balance
  Expense = "expense", // subtracts from balance
}

export type Category = {
  readonly name: string;
  readonly budgetLimit: number; // 0 = no limit
};

export type Transaction = {
  readonly id: number;
  readonly amount: number;
  readonly category: string;
  readonly type: TransactionType;
  readonly description: string;
  readonly year: number;
  readonly month: number; // 1–12
  readonly day: number;
};

// ── Custom error class ────────────────────────────────────────────────────────
//
// TypeScript uses class-based exceptions (same as Python/Java).
// Unlike Go (explicit error returns) and Rust (Result<T,E>), JavaScript
// throws exceptions — callers use try/catch.
//
// Extending Error gives us a `message` field and a proper stack trace.
// The `kind` field lets callers distinguish error types without string matching.

export class BudgetError extends Error {
  constructor(
    public readonly kind: "InvalidAmount" | "CategoryNotFound" | "InsufficientFunds",
    message: string
  ) {
    super(message);
    this.name = "BudgetError";
  }
}

// ── Helper type guards ────────────────────────────────────────────────────────

export function hasLimit(category: Category): boolean {
  return category.budgetLimit > 0;
}
