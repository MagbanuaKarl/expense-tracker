import { describe, it, expect, beforeEach } from "vitest";
import {
  validateExpenseInput,
  MAX_AMOUNT,
  MAX_NOTE_LENGTH,
} from "../expenseService";
import { getDemoExpenseStore, resetDemoExpenses } from "../demoExpenses";
import { ExpenseCategory } from "@/types";

describe("validateExpenseInput", () => {
  const validInput = {
    amount: 250.75,
    category: "Food" as ExpenseCategory,
    date: "2025-03-15",
    note: "Lunch",
  };

  it("accepts valid full and partial inputs", () => {
    expect(() =>
      validateExpenseInput(validInput, { requireAll: true })
    ).not.toThrow();
    expect(() =>
      validateExpenseInput({ amount: 100 }, { requireAll: false })
    ).not.toThrow();
  });

  it("rejects invalid amounts", () => {
    for (const badAmount of [0, -5, Number.NaN, Infinity, MAX_AMOUNT + 1]) {
      expect(() =>
        validateExpenseInput({ ...validInput, amount: badAmount }, { requireAll: true })
      ).toThrow();
    }
  });

  it("rejects invalid categories", () => {
    expect(() =>
      validateExpenseInput(
        { ...validInput, category: "Crypto" as ExpenseCategory },
        { requireAll: true }
      )
    ).toThrow();
  });

  it("rejects malformed calendar dates", () => {
    expect(() =>
      validateExpenseInput({ ...validInput, date: "2025-02-30" }, { requireAll: true })
    ).toThrow();
    expect(() =>
      validateExpenseInput({ ...validInput, date: "03/15/2025" }, { requireAll: true })
    ).toThrow();
  });

  it("rejects notes exceeding 200 characters", () => {
    expect(() =>
      validateExpenseInput(
        { ...validInput, note: "a".repeat(MAX_NOTE_LENGTH + 1) },
        { requireAll: true }
      )
    ).toThrow();
  });
});

describe("demoExpenses", () => {
  beforeEach(() => {
    resetDemoExpenses();
  });

  it("seeds realistic expenses and resets cleanly", () => {
    const store = getDemoExpenseStore();
    expect(store.length).toBeGreaterThanOrEqual(5);
    const initialCount = store.length;
    store.pop();
    expect(getDemoExpenseStore().length).toBe(initialCount - 1);

    resetDemoExpenses();
    expect(getDemoExpenseStore().length).toBe(initialCount);
  });
});
