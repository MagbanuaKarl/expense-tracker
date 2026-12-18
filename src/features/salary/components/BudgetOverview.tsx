"use client";

import { useMemo } from "react";
import {
  BudgetBreakdown,
  ALLOCATION_CATEGORIES,
  AllocationType,
  ExpenseFilters,
} from "@/types";
import { useExpenses } from "@/features/expenses/hooks/useExpenses";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { currentMonth, formatCurrency } from "@/lib/dateUtils";
import styles from "./Salary.module.css";

interface BudgetOverviewProps {
  breakdown: BudgetBreakdown;
}

export function BudgetOverview({ breakdown }: BudgetOverviewProps) {
  const { user, isDemo } = useAuth();
  const activeUserId = user?.uid ?? (isDemo ? "demo" : null);

  const filters: ExpenseFilters = useMemo(
    () => ({
      period: "monthly",
      value: currentMonth(),
    }),
    []
  );

  const { expenses, loading } = useExpenses(activeUserId, filters);

  const spendingByAllocation = useMemo(() => {
    const spending: Record<AllocationType, number> = {
      necessities: 0,
      savings: 0,
      discretionary: 0,
    };

    expenses.forEach((expense) => {
      for (const [allocationType, categories] of Object.entries(
        ALLOCATION_CATEGORIES
      )) {
        if (categories.includes(expense.category)) {
          spending[allocationType as AllocationType] += expense.amount;
          break;
        }
      }
    });

    return spending;
  }, [expenses]);

  if (loading) {
    return (
      <div className={styles.textCenter} style={{ padding: "2rem 0" }}>
        Loading expense data...
      </div>
    );
  }

  const totalSpent =
    spendingByAllocation.necessities +
    spendingByAllocation.savings +
    spendingByAllocation.discretionary;

  return (
    <div>
      <h2 className={styles.title}>Budget Overview</h2>

      <div className={styles.gridThree} style={{ marginBottom: "1.5rem" }}>
        <div className={styles.allocationCard}>
          <h3 className={styles.allocationCardHeader}>Net Monthly Income</h3>
          <p className={styles.valueAccent}>
            {formatCurrency(breakdown.netMonthly)}
          </p>
        </div>

        <div className={styles.allocationCard}>
          <h3 className={styles.allocationCardHeader}>Total Allocated</h3>
          <p className={styles.valueGreen}>
            {formatCurrency(breakdown.netMonthly)}
          </p>
        </div>

        <div className={styles.allocationCard}>
          <h3 className={styles.allocationCardHeader}>Total Spent This Month</h3>
          <p className={styles.valueBlue}>{formatCurrency(totalSpent)}</p>
        </div>
      </div>

      <div style={{ display: "grid", gap: "0.8rem" }}>
        <h3 className={styles.allocationCardHeader}>Monthly Budget Breakdown</h3>

        {Object.entries(ALLOCATION_CATEGORIES).map(
          ([allocationType, categories]) => {
            const allocated =
              breakdown.allocations[allocationType as AllocationType];
            const spent =
              spendingByAllocation[allocationType as AllocationType] || 0;
            const remaining = allocated - spent;
            const percentage =
              allocated > 0
                ? (spent / allocated) * 100
                : spent > 0
                ? 100
                : 0;

            const barClass =
              percentage > 100
                ? styles.progressFillRed
                : percentage > 80
                ? styles.progressFillYellow
                : styles.progressFillGreen;

            return (
              <div key={allocationType} className={styles.allocationCard}>
                <div
                  className={styles.flexBetween}
                  style={{ marginBottom: "0.6rem" }}
                >
                  <div>
                    <h4
                      className={styles.allocationCardHeader}
                      style={{ textTransform: "capitalize", margin: 0 }}
                    >
                      {allocationType}
                    </h4>
                    <p
                      className={styles.helperText}
                      style={{ margin: "0.2rem 0 0" }}
                    >
                      {categories.join(", ")}
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ margin: 0, fontWeight: 700 }}>
                      {formatCurrency(allocated)}
                    </p>
                    <p
                      className={styles.helperText}
                      style={{ margin: 0, fontSize: "0.8rem" }}
                    >
                      allocated
                    </p>
                  </div>
                </div>

                <div>
                  <div
                    className={styles.flexBetween}
                    style={{ fontSize: "0.9rem", marginBottom: "0.35rem" }}
                  >
                    <span>Spent: {formatCurrency(spent)}</span>
                    <span>Remaining: {formatCurrency(remaining)}</span>
                  </div>
                  <div className={styles.progressBar}>
                    <div
                      className={barClass}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                  <p
                    className={styles.helperText}
                    style={{ fontSize: "0.8rem", marginTop: "0.4rem" }}
                  >
                    {allocated > 0
                      ? `${percentage.toFixed(1)}% of allocated budget used`
                      : spent > 0
                      ? "Spent without an allocation"
                      : "0.0% allocated"}
                  </p>
                </div>
              </div>
            );
          }
        )}
      </div>

      <div className={styles.allocationCard} style={{ marginTop: "1rem" }}>
        <h4
          className={styles.allocationCardHeader}
          style={{ marginBottom: "0.5rem" }}
        >
          💡 Tips
        </h4>
        <ul className={styles.bulletList}>
          <li>Track your expenses regularly to stay within your allocations</li>
          <li>Adjust your allocations if your spending patterns change</li>
          <li>Consider increasing savings if you&apos;re consistently under budget</li>
          <li>Review your budget monthly and make adjustments as needed</li>
        </ul>
      </div>
    </div>
  );
}
