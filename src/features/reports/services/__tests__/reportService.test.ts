import { describe, it, expect } from "vitest";
import { computeReport } from "../reportService";
import { Expense } from "@/types";

function makeExpense(overrides: Partial<Expense>): Expense {
  return {
    id: "1",
    userId: "u1",
    amount: 100,
    category: "Food",
    date: "2025-03-10",
    createdAt: new Date(),
    month: "2025-03",
    week: "2025-W11",
    ...overrides,
  };
}

describe("computeReport", () => {
  it("handles an empty expense list", () => {
    const report = computeReport([], "2025-03");
    expect(report.totalSpending).toBe(0);
    expect(report.breakdown).toEqual([]);
    expect(report.topCategory).toBeNull();
    expect(report.expenseCount).toBe(0);
  });

  it("groups by category, calculates percentages, and sorts descending", () => {
    const expenses = [
      makeExpense({ id: "1", category: "Food", amount: 250 }),
      makeExpense({ id: "2", category: "Housing", amount: 500 }),
      makeExpense({ id: "3", category: "Food", amount: 250 }),
    ];

    const report = computeReport(expenses, "2025-03");
    expect(report.totalSpending).toBe(1000);
    expect(report.expenseCount).toBe(3);
    expect(report.breakdown).toHaveLength(2);
    expect(report.topCategory?.category).toBe("Food"); // 500 each, Food inserted first or tie
    expect(report.breakdown[0].percentage).toBeCloseTo(50);
    expect(report.breakdown[1].percentage).toBeCloseTo(50);
  });
});
