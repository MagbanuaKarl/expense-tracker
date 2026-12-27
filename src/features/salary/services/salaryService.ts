import { SalaryData, SalaryDeductions, BudgetBreakdown } from "@/types";
import { roundCurrency } from "@/lib/dateUtils";

export class SalaryCalculator {
  // Standard employee deduction rates (Philippines — 2025+ RA 11199 / PhilHealth / Pag-IBIG)
  private static readonly STANDARD_RATES = {
    sss: 0.05, // 5% employee share (effective Jan 2025 under RA 11199; 15% total)
    philHealth: 0.025, // 2.5% employee share (5% total split equally)
    pagIbig: (salary: number) => (salary > 1500 ? 0.02 : 0.01), // 2% or 1%
  };

  // Statutory monthly employee deduction floors and ceilings
  private static readonly MIN_DEDUCTIONS = {
    philHealth: 250, // 2.5% of ₱10,000 minimum monthly basic salary floor
  };

  private static readonly MAX_DEDUCTIONS = {
    sss: 1000, // 5% of ₱20,000 regular MSC ceiling (custom override supports WISP/MPF up to ₱1,750)
    philHealth: 2500, // 2.5% of ₱100,000 monthly salary ceiling
    pagIbig: 200, // 2% of ₱10,000 monthly compensation ceiling
  };

  // TRAIN Law annual income tax brackets (2023+ schedule, contiguous bounds)
  private static readonly TAX_BRACKETS = [
    { min: 0, max: 250000, rate: 0 },
    { min: 250000, max: 400000, rate: 0.15 },
    { min: 400000, max: 800000, rate: 0.20 },
    { min: 800000, max: 2000000, rate: 0.25 },
    { min: 2000000, max: 8000000, rate: 0.30 },
    { min: 8000000, max: Infinity, rate: 0.35 },
  ];

  static calculateStandardDeductions(monthlySalary: number): SalaryDeductions {
    const safeSalary = Math.max(0, monthlySalary);
    if (safeSalary === 0) {
      return { sss: 0, philHealth: 0, pagIbig: 0 };
    }

    const sss = roundCurrency(
      Math.min(safeSalary * this.STANDARD_RATES.sss, this.MAX_DEDUCTIONS.sss)
    );
    const philHealth = roundCurrency(
      Math.min(
        Math.max(
          safeSalary * this.STANDARD_RATES.philHealth,
          this.MIN_DEDUCTIONS.philHealth
        ),
        this.MAX_DEDUCTIONS.philHealth
      )
    );
    const pagIbig = roundCurrency(
      Math.min(
        safeSalary * this.STANDARD_RATES.pagIbig(safeSalary),
        this.MAX_DEDUCTIONS.pagIbig
      )
    );

    return { sss, philHealth, pagIbig };
  }

  static calculateAnnualTax(annualTaxableIncome: number): number {
    if (annualTaxableIncome <= 0) return 0;

    let tax = 0;
    for (const bracket of this.TAX_BRACKETS) {
      if (annualTaxableIncome <= bracket.min) break;

      const taxableInBracket =
        Math.min(annualTaxableIncome, bracket.max) - bracket.min;
      tax += taxableInBracket * bracket.rate;
    }

    return roundCurrency(tax);
  }

  static calculateBudgetBreakdown(salaryData: SalaryData): BudgetBreakdown {
    const { monthlySalary, customDeductions, allocations } = salaryData;

    const standardDeductions = this.calculateStandardDeductions(monthlySalary);
    const actualDeductions: SalaryDeductions = {
      sss: roundCurrency(customDeductions?.sss ?? standardDeductions.sss),
      philHealth: roundCurrency(
        customDeductions?.philHealth ?? standardDeductions.philHealth
      ),
      pagIbig: roundCurrency(
        customDeductions?.pagIbig ?? standardDeductions.pagIbig
      ),
    };

    const totalMonthlyDeductions =
      actualDeductions.sss + actualDeductions.philHealth + actualDeductions.pagIbig;
    const annualTaxableIncome = roundCurrency(
      Math.max(0, (monthlySalary - totalMonthlyDeductions) * 12)
    );
    const annualTax = this.calculateAnnualTax(annualTaxableIncome);
    const monthlyTax = roundCurrency(annualTax / 12);
    const netMonthly = roundCurrency(
      Math.max(0, monthlySalary - totalMonthlyDeductions - monthlyTax)
    );

    const allocatedAmounts = {
      necessities: roundCurrency((netMonthly * allocations.necessities) / 100),
      savings: roundCurrency((netMonthly * allocations.savings) / 100),
      discretionary: roundCurrency(
        (netMonthly * allocations.discretionary) / 100
      ),
    };

    return {
      grossMonthly: monthlySalary,
      standardDeductions,
      actualDeductions,
      annualTaxable: annualTaxableIncome,
      annualTax,
      monthlyTax,
      netMonthly,
      allocations: allocatedAmounts,
    };
  }
}
