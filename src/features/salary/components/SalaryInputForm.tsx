"use client";

import { useState } from "react";
import { SalaryData } from "@/types";
import { MAX_AMOUNT } from "@/features/expenses/services/expenseService";
import styles from "./Salary.module.css";

interface SalaryInputFormProps {
  initialData: SalaryData | null;
  onSave: (data: Omit<SalaryData, "createdAt" | "updatedAt">) => Promise<void>;
  saving: boolean;
}

export function SalaryInputForm({
  initialData,
  onSave,
  saving,
}: SalaryInputFormProps) {
  const [monthlySalary, setMonthlySalary] = useState(
    initialData?.monthlySalary?.toString() ?? ""
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const salary = parseFloat(monthlySalary);
    if (!Number.isFinite(salary) || salary <= 0 || salary > MAX_AMOUNT) {
      setError(
        `Please enter a valid monthly salary between ₱0.01 and ₱${MAX_AMOUNT.toLocaleString()}.`
      );
      return;
    }

    try {
      await onSave({
        monthlySalary: salary,
        ...(initialData?.customDeductions
          ? { customDeductions: initialData.customDeductions }
          : {}),
        allocations: initialData?.allocations ?? {
          necessities: 50,
          savings: 20,
          discretionary: 30,
        },
      });
    } catch {
      setError("Failed to save salary. Please try again.");
    }
  };

  return (
    <div className={styles.cardSpacing}>
      <div className={styles.textCenter}>
        <div className={styles.iconCircle}>
          <span>💰</span>
        </div>
        <h2 className={styles.title}>Enter Your Monthly Salary</h2>
        <p className={styles.subtitle}>
          Enter your gross monthly income to calculate your take-home pay and
          build your budget allocation.
        </p>
      </div>

      <form onSubmit={handleSubmit} className={styles.formStack}>
        <div className={styles.fieldGroup}>
          <label htmlFor="monthlySalary" className={styles.label}>
            Monthly Salary (₱)
          </label>
          <div className={styles.currencyField}>
            <span className={styles.currencyPrefix} aria-hidden="true">
              ₱
            </span>
            <input
              type="number"
              id="monthlySalary"
              value={monthlySalary}
              onChange={(e) => setMonthlySalary(e.target.value)}
              placeholder="0.00"
              className={`${styles.input} ${styles.currencyInput} ${styles.inputFocus}`}
              min="0.01"
              max={MAX_AMOUNT}
              step="0.01"
              required
            />
          </div>
          <p className={styles.helperText}>
            This is your gross monthly salary before deductions and taxes.
          </p>
          {error && <p className={styles.errorText}>{error}</p>}
        </div>

        <div className={styles.helpCard}>
          <div className={styles.flexRow}>
            <div className={styles.iconCircleSmall}>
              <span>ℹ️</span>
            </div>
            <div>
              <h3 className={styles.allocationCardHeader}>What happens next?</h3>
              <ul className={styles.bulletList}>
                <li>We calculate your after-tax income using Philippine TRAIN tax rates</li>
                <li>You review mandatory deductions (SSS, PhilHealth, Pag-IBIG)</li>
                <li>You can customize any deduction if your actual contribution differs</li>
                <li>You allocate percentages for necessities, savings, and discretionary spending</li>
              </ul>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className={`${styles.btnPrimary} ${saving ? styles.btnDisabled : ""}`}
        >
          {saving ? "Saving..." : "Continue to Salary Breakdown →"}
        </button>
      </form>
    </div>
  );
}
