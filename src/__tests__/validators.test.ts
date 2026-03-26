// validators.test.ts
//
// Vitest note: `describe` groups related tests; `it` (alias: `test`) is one case.
// `expect(...).toThrow()` checks that a function throws — equivalent to
// pytest.raises() in Python or EXPECT_THROW() in GTest.

import { describe, expect, it } from "vitest";
import { BudgetError } from "../models.js";
import { validateAmount, validateCategoryName } from "../validators.js";

describe("validateAmount", () => {
  // ── Passing cases ──────────────────────────────────────────────────────────

  it("accepts a positive amount", () => {
    expect(() => validateAmount(100)).not.toThrow();
  });

  it("accepts a small positive amount", () => {
    expect(() => validateAmount(0.01)).not.toThrow();
  });

  it("accepts a large amount", () => {
    expect(() => validateAmount(999_999.99)).not.toThrow();
  });

  it("rejects NaN", () => {
    expect(() => validateAmount(NaN)).toThrow(BudgetError);
  });

  it("rejects Infinity", () => {
    expect(() => validateAmount(Infinity)).toThrow(BudgetError);
  });

  it("rejects negative Infinity", () => {
    expect(() => validateAmount(-Infinity)).toThrow(BudgetError);
  });

  // ── 🐛 BUG #1 — FAILS ─────────────────────────────────────────────────────
  //
  // Expected: validateAmount(-50) throws BudgetError
  // Actual:   validateAmount(-50) returns without throwing (guard is missing)

  it("rejects a negative amount", () => {
    expect(() => validateAmount(-50)).toThrow(BudgetError); // BUG #1: does not throw
  });
});

describe("validateCategoryName", () => {
  it("accepts a valid name", () => {
    expect(() => validateCategoryName("Groceries")).not.toThrow();
  });

  it("accepts a name with spaces", () => {
    expect(() => validateCategoryName("Monthly Rent")).not.toThrow();
  });

  it("rejects an empty string", () => {
    expect(() => validateCategoryName("")).toThrow(BudgetError);
  });

  it("rejects a whitespace-only string", () => {
    expect(() => validateCategoryName("   ")).toThrow(BudgetError);
  });
});
