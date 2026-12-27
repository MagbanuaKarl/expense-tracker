"use client";

import { useState } from "react";
import { BudgetBreakdown, SalaryDeductions } from "@/types";
import { formatCurrency } from "@/lib/dateUtils";
import { MAX_AMOUNT } from "@/features/expenses/services/expenseService";
import styles from "./Salary.module.css";

interface SalaryBreakdownProps {
  breakdown: BudgetBreakdown;
  initialCustomDeductions?: Partial<SalaryDeductions>;
  onUpdateDeductions: (deductions: Partial<SalaryDeductions>) => Promise<void>;
  onNext: () => void;
  saving: boolean;
}

const DEDUCTION_FIELDS: { key: keyof SalaryDeductions; label: string }[] = [
  { key: "sss", label: "SSS (₱)" },
  { key: "philHealth", label: "PhilHealth (₱)" },
  { key: "pagIbig", label: "Pag-IBIG (₱)" },
];

export function SalaryBreakdown({
  breakdown,
  initialCustomDeductions,
  onUpdateDeductions,
  onNext,
  saving,
}: SalaryBreakdownProps) {
  const [inputs, setInputs] = useState<Record<keyof SalaryDeductions, string>>({
    sss:
      initialCustomDeductions?.sss !== undefined
        ? String(initialCustomDeductions.sss)
        : "",
    philHealth:
      initialCustomDeductions?.philHealth !== undefined
        ? String(initialCustomDeductions.philHealth)
        : "",
    pagIbig:
      initialCustomDeductions?.pagIbig !== undefined
        ? String(initialCustomDeductions.pagIbig)
        : "",
  });
  const [error, setError] = useState<string | null>(null);

  const handleSaveDeductions = async () => {
    setError(null);
    const nextCustom: Partial<SalaryDeductions> = {};

    for (const { key } of DEDUCTION_FIELDS) {
      const raw = inputs[key].trim();
      if (raw === "") continue;
      const parsed = parseFloat(raw);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_AMOUNT) {
        setError(
          `Deductions must be valid numbers between ₱0 and ₱${MAX_AMOUNT.toLocaleString()}.`
        );
        return;
      }
      nextCustom[key] = parsed;
    }

    const hadCustom =
      initialCustomDeductions &&
      Object.keys(initialCustomDeductions).length > 0;
    const hasCustom = Object.keys(nextCustom).length > 0;

    try {
      if (hasCustom || hadCustom) {
        await onUpdateDeductions(nextCustom);
      }
      onNext();
    } catch {
      setError("Failed to save deductions. Please try again.");
    }
  };

  const totalDeductions =
    breakdown.actualDeductions.sss +
    breakdown.actualDeductions.philHealth +
    breakdown.actualDeductions.pagIbig;

  return (
    <div className={styles.cardSpacing}>
      <div className={styles.textCenter}>
        <div className={styles.iconCircle}>
          <span>📊</span>
        </div>
        <h2 className={styles.title}>Salary Breakdown</h2>
        <p className={styles.subtitle}>
          Review your deductions and tax calculations. Leave fields blank to use
          standard rates.
        </p>
      </div>

      <div className={styles.gridTwo}>
        <div className={styles.allocationCard}>
          <h3 className={styles.allocationCardHeader}>
            <span style={{ marginRight: "0.5rem" }}>💰</span>
            Income &amp; Deductions
          </h3>
          <div className={styles.summaryRows}>
            <div className={`${styles.flexBetween} ${styles.dividerBottom}`}>
              <span className={styles.textMuted}>Gross Monthly Salary:</span>
              <span className={`${styles.valuePrimary} ${styles.valueGreen}`}>
                {formatCurrency(breakdown.grossMonthly)}
              </span>
            </div>

            <div className={styles.deductionList}>
              <div className={styles.sectionEyebrow}>Mandatory Deductions</div>
              <div className={styles.flexBetween}>
                <span>SSS:</span>
                <strong>{formatCurrency(breakdown.actualDeductions.sss)}</strong>
              </div>
              <div className={styles.flexBetween}>
                <span>PhilHealth:</span>
                <strong>
                  {formatCurrency(breakdown.actualDeductions.philHealth)}
                </strong>
              </div>
              <div className={styles.flexBetween}>
                <span>Pag-IBIG:</span>
                <strong>
                  {formatCurrency(breakdown.actualDeductions.pagIbig)}
                </strong>
              </div>
              <div className={`${styles.flexBetween} ${styles.dividerTop}`}>
                <span>Total Deductions:</span>
                <span className={styles.valueRed}>
                  -{formatCurrency(totalDeductions)}
                </span>
              </div>
            </div>

            <div className={styles.flexBetween}>
              <span>Monthly Tax:</span>
              <span className={styles.valueRed}>
                -{formatCurrency(breakdown.monthlyTax)}
              </span>
            </div>

            <div className={`${styles.flexBetween} ${styles.netRow}`}>
              <span>Net Monthly Income:</span>
              <span className={styles.valueGreen}>
                {formatCurrency(breakdown.netMonthly)}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.allocationCard}>
          <h3 className={styles.allocationCardHeader}>
            <span style={{ marginRight: "0.5rem" }}>⚙️</span>
            Customize Deductions
          </h3>
          <p className={styles.helperText} style={{ marginBottom: "1rem" }}>
            Enter your actual monthly contributions if they differ from standard
            rates. Clear a field to revert to the standard rate.
          </p>

          <div className={styles.formStack}>
            {DEDUCTION_FIELDS.map(({ key, label }) => (
              <div key={key}>
                <label htmlFor={`deduction-${key}`} className={styles.label}>
                  {label}
                </label>
                <div className={styles.currencyField}>
                  <span className={styles.currencyPrefix} aria-hidden="true">
                    ₱
                  </span>
                  <input
                    id={`deduction-${key}`}
                    type="number"
                    value={inputs[key]}
                    onChange={(e) =>
                      setInputs((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    placeholder={`Standard: ${formatCurrency(
                      breakdown.standardDeductions[key]
                    )}`}
                    className={`${styles.input} ${styles.currencyInput} ${styles.inputFocus}`}
                    min="0"
                    max={MAX_AMOUNT}
                    step="0.01"
                  />
                </div>
              </div>
            ))}
          </div>
          {error && <p className={styles.errorText}>{error}</p>}
        </div>
      </div>

      <div className={styles.textCenter} style={{ marginTop: "1.5rem" }}>
        <button
          type="button"
          onClick={handleSaveDeductions}
          disabled={saving}
          className={`${styles.btnPrimary} ${saving ? styles.btnDisabled : ""}`}
        >
          {saving ? "Saving..." : "Continue to Budget Allocation →"}
        </button>
      </div>
    </div>
  );
}
