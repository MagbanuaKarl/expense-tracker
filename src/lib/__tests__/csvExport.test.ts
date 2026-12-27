import { describe, it, expect } from "vitest";
import { expensesToCsv } from "../csvExport";
import { Expense } from "@/types";

function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "1",
    userId: "u1",
    amount: 150.5,
    category: "Food",
    note: "Lunch",
    date: "2025-03-10",
    createdAt: new Date(),
    month: "2025-03",
    week: "2025-W11",
    ...overrides,
  };
}

describe("expensesToCsv", () => {
  it("exports header and rows with 2-decimal amounts", () => {
    const csv = expensesToCsv([makeExpense()]);
    expect(csv).toBe(
      "Date,Category,Amount (PHP),Note\r\n2025-03-10,Food,150.50,Lunch"
    );
  });

  it("escapes commas and double quotes per RFC 4180", () => {
    const csv = expensesToCsv([
      makeExpense({ note: 'Coffee, "iced" latte' }),
    ]);
    expect(csv).toContain('"Coffee, ""iced"" latte"');
  });

  it("neutralizes spreadsheet formula injection characters", () => {
    const csv = expensesToCsv([
      makeExpense({ note: "=SUM(A1:A10)" }),
      makeExpense({ note: "+cmd|' /C calc'!A0" }),
    ]);
    expect(csv).toContain("'=SUM(A1:A10)");
    expect(csv).toContain("'+cmd|' /C calc'!A0");
  });
});
