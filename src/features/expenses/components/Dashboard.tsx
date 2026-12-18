"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { User } from "firebase/auth";
import {
  Expense,
  ExpenseCategory,
  EXPENSE_CATEGORIES,
  ExpenseFilters,
  ReportPeriod,
} from "@/types";
import { currentMonth, currentWeek } from "@/lib/dateUtils";
import { useExpenses } from "@/features/expenses/hooks/useExpenses";
import { useReport } from "@/features/reports/hooks/useReport";
import { useSalary } from "@/features/salary";
import { ExpenseForm } from "@/features/expenses/components/ExpenseForm";
import { ExpenseList } from "@/features/expenses/components/ExpenseList";
import { SummaryCard } from "@/features/reports/components/SummaryCard";
import { CategoryBreakdown } from "@/features/reports/components/CategoryBreakdown";
import { PeriodNavigator } from "@/features/reports/components/PeriodNavigator";
import { TopBar } from "@/components/TopBar";
import styles from "./Dashboard.module.css";

interface DashboardProps {
  user: User;
}

export function Dashboard({ user }: DashboardProps) {
  const [period, setPeriod] = useState<ReportPeriod>("monthly");
  const [periodValue, setPeriodValue] = useState(currentMonth());
  const [categoryFilter, setCategoryFilter] = useState<
    ExpenseCategory | undefined
  >(undefined);
  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const periodFilters: ExpenseFilters = useMemo(
    () => ({ period, value: periodValue }),
    [period, periodValue]
  );

  // Single Firestore query for the active period; filter by category in memory
  const {
    expenses: allExpenses,
    loading,
    error,
    addExpense,
    editExpense,
    removeExpense,
  } = useExpenses(user.uid, periodFilters);

  const filteredExpenses = useMemo(
    () =>
      categoryFilter
        ? allExpenses.filter((e) => e.category === categoryFilter)
        : allExpenses,
    [allExpenses, categoryFilter]
  );

  const availableCategories = useMemo(
    () =>
      EXPENSE_CATEGORIES.filter((cat) =>
        allExpenses.some((e) => e.category === cat)
      ),
    [allExpenses]
  );

  const report = useReport(allExpenses, periodValue);
  const { hasSalaryData, loading: salaryLoading } = useSalary();

  function handlePeriodChange(newPeriod: ReportPeriod) {
    setPeriod(newPeriod);
    setCategoryFilter(undefined);
    setPeriodValue(
      newPeriod === "monthly" ? currentMonth() : currentWeek()
    );
  }

  function handlePeriodValueChange(value: string) {
    setPeriodValue(value);
    setCategoryFilter(undefined);
  }

  function handleEdit(expense: Expense) {
    setEditingExpense(expense);
    setShowForm(true);
  }

  function handleCloseForm() {
    setShowForm(false);
    setEditingExpense(null);
  }

  function showNotification(message: string) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setNotification(message);
    toastTimerRef.current = setTimeout(() => {
      setNotification(null);
      toastTimerRef.current = null;
    }, 3000);
  }

  async function handleFormSubmit(input: Parameters<typeof addExpense>[0]) {
    if (editingExpense) {
      await editExpense(editingExpense.id, input);
      showNotification("Expense updated successfully");
    } else {
      await addExpense(input);
      showNotification("Expense added successfully");
    }
    handleCloseForm();
  }

  async function handleDeleteExpense(id: string) {
    try {
      await removeExpense(id);
      showNotification("Expense deleted successfully");
    } catch (err) {
      console.error(err);
      showNotification("Failed to delete expense. Please try again.");
    }
  }

  return (
    <div className={styles.shell}>
      <TopBar currentPage="expenses" />

      <main className={styles.main}>
        <div className={styles.content}>
          <AnimatePresence>
            {notification && (
              <motion.div
                className={styles.toast}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {notification}
              </motion.div>
            )}
          </AnimatePresence>

          <PeriodNavigator
            period={period}
            value={periodValue}
            onPeriodChange={handlePeriodChange}
            onValueChange={handlePeriodValueChange}
          />

          {!salaryLoading && !hasSalaryData && (
            <div className={styles.salaryBanner}>
              <div className={styles.salaryBannerBody}>
                <div className={styles.salaryBannerHeader}>
                  <span className={styles.salaryBannerIcon} aria-hidden="true">
                    ◈
                  </span>
                  <h3 className={styles.salaryBannerTitle}>
                    Set up your salary &amp; budget
                  </h3>
                </div>
                <p className={styles.salaryBannerText}>
                  Calculate your Philippine after-tax income and track monthly
                  spending against your necessities, savings, and discretionary
                  targets.
                </p>
                <Link href="/salary" className={styles.salaryBannerCta}>
                  Configure budget →
                </Link>
              </div>
            </div>
          )}

          <div className={styles.reportGrid}>
            <SummaryCard report={report} period={period} />
            <CategoryBreakdown report={report} />
          </div>

          <div className={styles.listSection}>
            <div className={styles.listHeader}>
              <h2 className={styles.listTitle}>Transactions</h2>
              <button
                className={styles.addBtn}
                onClick={() => setShowForm(true)}
              >
                + Add Expense
              </button>
            </div>

            <ExpenseList
              expenses={filteredExpenses}
              availableCategories={availableCategories}
              loading={loading}
              error={error}
              categoryFilter={categoryFilter}
              onCategoryFilter={setCategoryFilter}
              onEdit={handleEdit}
              onDelete={handleDeleteExpense}
            />
          </div>
        </div>
      </main>

      {showForm && (
        <ExpenseForm
          initialValues={editingExpense ?? undefined}
          onSubmit={handleFormSubmit}
          onCancel={handleCloseForm}
        />
      )}
    </div>
  );
}
