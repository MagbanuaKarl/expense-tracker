"use client";

import { PeriodReport, ReportPeriod } from "@/types";
import {
  daysElapsedInPeriod,
  formatCurrency,
  formatMonth,
  formatWeek,
} from "@/lib/dateUtils";
import { CATEGORY_META } from "@/features/expenses/components/categoryMeta";
import styles from "./SummaryCard.module.css";

interface SummaryCardProps {
  report: PeriodReport;
  period: ReportPeriod;
}

export function SummaryCard({ report, period }: SummaryCardProps) {
  const label =
    period === "monthly"
      ? formatMonth(report.period)
      : formatWeek(report.period);

  const topMeta = report.topCategory
    ? CATEGORY_META[report.topCategory.category]
    : null;

  const daysElapsed = daysElapsedInPeriod(period, report.period);
  const dailyAvg = daysElapsed > 0 ? report.totalSpending / daysElapsed : 0;
  const avgPerTxn =
    report.expenseCount > 0 ? report.totalSpending / report.expenseCount : 0;

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.label}>{label}</span>
        <span className={styles.count}>
          {report.expenseCount}{" "}
          {report.expenseCount === 1 ? "expense" : "expenses"}
        </span>
      </div>

      <div className={styles.total}>
        <span className={styles.totalAmount}>
          {formatCurrency(report.totalSpending)}
        </span>
        <span className={styles.totalLabel}>total spent</span>
      </div>

      {report.expenseCount > 0 && (
        <div className={styles.metricsRow}>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>Daily avg</span>
            <span className={styles.metricValue}>
              {formatCurrency(dailyAvg)}
            </span>
          </div>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>Avg / expense</span>
            <span className={styles.metricValue}>
              {formatCurrency(avgPerTxn)}
            </span>
          </div>
        </div>
      )}

      {report.topCategory && topMeta && (
        <div className={styles.topCategory}>
          <span className={styles.topLabel}>Most spent on</span>
          <div className={styles.topPill} style={{ borderColor: topMeta.color }}>
            <span
              className={styles.topDot}
              style={{ background: topMeta.color }}
              aria-hidden="true"
            />
            <span className={styles.topName}>
              {topMeta.emoji} {report.topCategory.category}
            </span>
            <span className={styles.topAmount}>
              {formatCurrency(report.topCategory.total)}
            </span>
            <span className={styles.topPct}>
              {report.topCategory.percentage.toFixed(1)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
