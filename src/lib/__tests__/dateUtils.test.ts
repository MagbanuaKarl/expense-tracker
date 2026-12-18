import { describe, it, expect } from "vitest";
import {
  dateToMonth,
  dateToWeek,
  prevMonth,
  nextMonth,
  prevWeek,
  nextWeek,
  formatCurrency,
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
});
