// validators.ts — input validation for the budget tracker.
//
// BUG #1: validateAmount() is missing the `amount <= 0` guard.
// validateAmount(-50) returns without throwing — negative amounts pass silently.
//
// Debugging practice:
//   1. Run the "negative amount is rejected" test with <leader>tn — it FAILS.
//   2. Set a breakpoint on the `return` statement with \b.
//   3. <leader>td → pwa-node DAP launches; step through with \n.
//   4. You'll see execution skips straight to `return` without entering any guard.
//   5. Fix: uncomment the `amount <= 0` block below.

import { BudgetError } from "./models.js";

/**
 * Throws BudgetError if amount is not a finite positive number.
 *
 * BUG #1: the `amount <= 0` guard is commented out.
 */
export function validateAmount(amount: number): void {
  if (!Number.isFinite(amount)) {
    throw new BudgetError("InvalidAmount", `Amount must be finite, got ${amount}`);
  }
  // BUG #1: Missing guard — uncomment to fix:
  // if (amount <= 0) {
  //   throw new BudgetError("InvalidAmount", `Amount must be positive, got ${amount}`);
  // }
}

/**
 * Throws BudgetError if category name is empty.
 */
export function validateCategoryName(name: string): void {
  if (name.trim() === "") {
    throw new BudgetError("CategoryNotFound", "Category name cannot be empty");
  }
}
