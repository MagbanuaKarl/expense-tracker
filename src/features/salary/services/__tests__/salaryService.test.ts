import { describe, it, expect } from "vitest";
import { SalaryCalculator } from "../salaryService";
import { SalaryData } from "@/types";

describe("SalaryCalculator", () => {
  it("caps SSS, PhilHealth, and Pag-IBIG at statutory ceilings", () => {
    const low = SalaryCalculator.calculateStandardDeductions(1000);
    expect(low.sss).toBeCloseTo(45);
    expect(low.philHealth).toBeCloseTo(25);
    expect(low.pagIbig).toBeCloseTo(10); // 1% for salary <= 1500

    const high = SalaryCalculator.calculateStandardDeductions(150000);
    expect(high.sss).toBe(900);
    expect(high.philHealth).toBe(2500);
    expect(high.pagIbig).toBe(200);
  });

  it("computes TRAIN annual tax accurately across bracket boundaries", () => {
    expect(SalaryCalculator.calculateAnnualTax(0)).toBe(0);
    expect(SalaryCalculator.calculateAnnualTax(250000)).toBe(0);
    // 400k -> 15% of 150,000 = 22,500
    expect(SalaryCalculator.calculateAnnualTax(400000)).toBeCloseTo(22500);
    // 800k -> 22,500 + 20% of 400,000 = 102,500
    expect(SalaryCalculator.calculateAnnualTax(800000)).toBeCloseTo(102500);
    // 2,000,000 -> 102,500 + 25% of 1,200,000 = 402,500
    expect(SalaryCalculator.calculateAnnualTax(2000000)).toBeCloseTo(402500);
  });

  it("calculates net monthly pay and allocations using custom deductions", () => {
    const data: SalaryData = {
      monthlySalary: 50000,
      customDeductions: { sss: 1000 },
      allocations: { necessities: 50, savings: 30, discretionary: 20 },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = SalaryCalculator.calculateBudgetBreakdown(data);
    expect(result.actualDeductions.sss).toBe(1000);
    expect(result.actualDeductions.philHealth).toBe(1250);
    expect(result.actualDeductions.pagIbig).toBe(200);
    expect(result.allocations.necessities).toBeCloseTo(result.netMonthly * 0.5);
    expect(result.allocations.savings).toBeCloseTo(result.netMonthly * 0.3);
    expect(result.allocations.discretionary).toBeCloseTo(result.netMonthly * 0.2);
  });

  it("clamps taxable income and net pay to zero if deductions exceed salary", () => {
    const data: SalaryData = {
      monthlySalary: 1000,
      customDeductions: { sss: 2000 },
      allocations: { necessities: 50, savings: 20, discretionary: 30 },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = SalaryCalculator.calculateBudgetBreakdown(data);
    expect(result.annualTaxable).toBe(0);
    expect(result.annualTax).toBe(0);
    expect(result.netMonthly).toBe(0);
  });
});
