import { describe, it, expect } from "vitest";
import {
  dateToMonth,
  dateToWeek,
  prevMonth,
  nextMonth,
  prevWeek,
  nextWeek,
  formatCurrency,
  roundCurrency,
  isValidDateString,
  formatExpenseDate,
  daysElapsedInPeriod,
} from "../dateUtils";

describe("dateUtils", () => {
  it("extracts YYYY-MM month keys", () => {
    expect(dateToMonth("2025-03-15")).toBe("2025-03");
  });

  it("computes ISO week keys across year boundaries", () => {
    expect(dateToWeek("2021-01-01")).toBe("2020-W53");
    expect(dateToWeek("2021-01-04")).toBe("2021-W01");
    expect(dateToWeek("2024-12-30")).toBe("2025-W01");
  });

  it("navigates months across year boundaries", () => {
    expect(prevMonth("2025-01")).toBe("2024-12");
    expect(nextMonth("2024-12")).toBe("2025-01");
  });

  it("navigates ISO weeks without skipping or looping on year boundaries", () => {
    expect(prevWeek("2021-W02")).toBe("2021-W01");
    expect(prevWeek("2021-W01")).toBe("2020-W53");
    expect(nextWeek("2020-W53")).toBe("2021-W01");
    expect(nextWeek("2021-W01")).toBe("2021-W02");
    expect(nextWeek("2024-W52")).toBe("2025-W01");
    expect(prevWeek("2025-W01")).toBe("2024-W52");
  });

  it("formats PHP currency with exactly 2 decimal places", () => {
    expect(formatCurrency(1234.567)).toContain("1,234.57");
    expect(formatCurrency(50)).toContain("50.00");
  });

  it("rounds floating-point currency cleanly to centavos", () => {
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
    expect(roundCurrency(19.995)).toBe(20);
  });

  it("validates calendar date strings strictly", () => {
    expect(isValidDateString("2025-03-15")).toBe(true);
    expect(isValidDateString("2024-02-29")).toBe(true);
    expect(isValidDateString("2025-02-29")).toBe(false);
    expect(isValidDateString("2025-13-01")).toBe(false);
    expect(isValidDateString("not-a-date")).toBe(false);
  });

  it("formats expense dates with friendly relative labels", () => {
    const now = new Date(2025, 2, 15); // 2025-03-15
    expect(formatExpenseDate("2025-03-15", now)).toBe("Today");
    expect(formatExpenseDate("2025-03-14", now)).toBe("Yesterday");
    expect(formatExpenseDate("2025-03-01", now)).toBe("Mar 1");
    expect(formatExpenseDate("2024-12-25", now)).toBe("Dec 25, 2024");
  });

  it("calculates days elapsed in current and past periods", () => {
    const now = new Date(2025, 2, 12); // Wednesday 2025-03-12 (2025-W11)
    expect(daysElapsedInPeriod("monthly", "2025-03", now)).toBe(12);
    expect(daysElapsedInPeriod("monthly", "2025-02", now)).toBe(28);
    expect(daysElapsedInPeriod("weekly", "2025-W11", now)).toBe(3);
    expect(daysElapsedInPeriod("weekly", "2025-W10", now)).toBe(7);
  });
});
