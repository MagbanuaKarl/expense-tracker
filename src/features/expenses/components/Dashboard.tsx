"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { User } from "firebase/auth";
import {
  Expense,
  ExpenseCategory,
  ExpenseInput,
  EXPENSE_CATEGORIES,
  ExpenseFilters,
  ReportPeriod,
} from "@/types";
import { currentMonth, currentWeek, formatCurrency } from "@/lib/dateUtils";
import { downloadExpensesCsv } from "@/lib/csvExport";
import { useExpenses } from "@/features/expenses/hooks/useExpenses";
import { useReport } from "@/features/reports/hooks/useReport";
import { useSalary } from "@/features/salary";
import { ExpenseForm } from "@/features/expenses/components/ExpenseForm";
import {
  ExpenseList,
  ExpenseSort,
} from "@/features/expenses/components/ExpenseList";
import { SummaryCard } from "@/features/reports/components/SummaryCard";
import { CategoryBreakdown } from "@/features/reports/components/CategoryBreakdown";
import { PeriodNavigator } from "@/features/reports/components/PeriodNavigator";
import { TopBar } from "@/components/TopBar";
import styles from "./Dashboard.module.css";

interface DashboardProps {
  user: User;
}

interface ToastState {
  message: string;
  undoExpense?: ExpenseInput;
}

export function Dashboard({ user }: DashboardProps) {
  const [period, setPeriod] = useState<ReportPeriod>("monthly");
  const [periodValue, setPeriodValue] = useState(currentMonth());
  const [categoryFilter, setCategoryFilter] = useState<
    ExpenseCategory | undefined
  >(undefined);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<ExpenseSort>("date-desc");
  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Keyboard shortcut: press "N" outside inputs to open Add Expense modal
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (showForm || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setEditingExpense(null);
        setShowForm(true);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showForm]);

  const periodFilters: ExpenseFilters = useMemo(
    () => ({ period, value: periodValue }),
    [period, periodValue]
  );

  // Single Firestore query for the active period; filter & sort in memory
  const {
    expenses: allExpenses,
    loading,
    error,
    addExpense,
    editExpense,
    removeExpense,
  } = useExpenses(user.uid, periodFilters);

  const filteredExpenses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = allExpenses.filter((e) => {
      if (categoryFilter && e.category !== categoryFilter) return false;
      if (query) {
        const noteMatch = e.note?.toLowerCase().includes(query) ?? false;
        const catMatch = e.category.toLowerCase().includes(query);
        if (!noteMatch && !catMatch) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case "date-asc":
        sorted.sort((a, b) => a.date.localeCompare(b.date));
        break;
      case "amount-desc":
        sorted.sort((a, b) => b.amount - a.amount);
        break;
      case "amount-asc":
        sorted.sort((a, b) => a.amount - b.amount);
        break;
      case "date-desc":
      default:
        sorted.sort((a, b) => b.date.localeCompare(a.date));
        break;
    }
    return sorted;
  }, [allExpenses, categoryFilter, searchQuery, sortBy]);

  const availableCategories = useMemo(
    () =>
      EXPENSE_CATEGORIES.filter((cat) =>
        allExpenses.some((e) => e.category === cat)
      ),
    [allExpenses]
  );

  const report = useReport(allExpenses, periodValue);
  const {
    hasSalaryData,
    budgetBreakdown,
    loading: salaryLoading,
  } = useSalary();

  function handlePeriodChange(newPeriod: ReportPeriod) {
    setPeriod(newPeriod);
    setCategoryFilter(undefined);
    setSearchQuery("");
    setPeriodValue(
      newPeriod === "monthly" ? currentMonth() : currentWeek()
    );
  }

  function handlePeriodValueChange(value: string) {
    setPeriodValue(value);
    setCategoryFilter(undefined);
    setSearchQuery("");
  }

  function handleEdit(expense: Expense) {
    setEditingExpense(expense);
    setShowForm(true);
  }

  function handleCloseForm() {
    setShowForm(false);
    setEditingExpense(null);
  }

  function showNotification(
    message: string,
    undoExpense?: ExpenseInput,
    durationMs: number = 3000
  ) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, undoExpense });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }

  async function handleFormSubmit(
    input: ExpenseInput,
    options?: { keepOpen?: boolean }
  ) {
    if (editingExpense) {
      await editExpense(editingExpense.id, input);
      showNotification("Expense updated");
      handleCloseForm();
    } else {
      await addExpense(input);
      showNotification("Expense added");
      if (!options?.keepOpen) {
        handleCloseForm();
      }
    }
  }

  async function handleDeleteExpense(expense: Expense) {
    try {
      await removeExpense(expense.id);
      showNotification(
        "Expense deleted",
        {
          amount: expense.amount,
          category: expense.category,
          note: expense.note,
          date: expense.date,
        },
        5000
      );
    } catch (err) {
      console.error(err);
      showNotification("Failed to delete expense. Please try again.");
    }
  }

  async function handleUndoDelete() {
    if (!toast?.undoExpense) return;
    const toRestore = toast.undoExpense;
    setToast(null);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    try {
      await addExpense(toRestore);
      showNotification("Expense restored");
    } catch (err) {
      console.error(err);
      showNotification("Failed to restore expense.");
    }
  }

  const budgetPct =
    period === "monthly" && budgetBreakdown && budgetBreakdown.netMonthly > 0
      ? (report.totalSpending / budgetBreakdown.netMonthly) * 100
      : null;

  return (
    <div className={styles.shell}>
      <TopBar currentPage="expenses" />

      <main className={styles.main}>
        <div className={styles.content}>
          {toast && (
            <div
              className={styles.toast}
              role="status"
              aria-live="polite"
            >
              <span>{toast.message}</span>
              {toast.undoExpense && (
                <button
                  type="button"
                  className={styles.toastUndoBtn}
                  onClick={handleUndoDelete}
                >
                  Undo
                </button>
              )}
            </div>
          )}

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

          {!salaryLoading &&
            hasSalaryData &&
            budgetBreakdown &&
            budgetPct !== null && (
              <div className={styles.budgetStrip}>
                <div className={styles.budgetStripHeader}>
                  <span className={styles.budgetStripLabel}>
                    Monthly budget used:{" "}
                    <strong>{budgetPct.toFixed(1)}%</strong>
                  </span>
                  <span className={styles.budgetStripMeta}>
                    {formatCurrency(report.totalSpending)} /{" "}
                    {formatCurrency(budgetBreakdown.netMonthly)} ·{" "}
                    <Link href="/salary" className={styles.budgetStripLink}>
                      Details →
                    </Link>
                  </span>
                </div>
                <div className={styles.budgetBarTrack}>
                  <div
                    className={`${styles.budgetBarFill} ${
                      budgetPct > 100
                        ? styles.budgetOver
                        : budgetPct > 80
                        ? styles.budgetWarn
                        : styles.budgetOk
                    }`}
                    style={{ width: `${Math.min(budgetPct, 100)}%` }}
                  />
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
              <div className={styles.listHeaderActions}>
                {filteredExpenses.length > 0 && (
                  <button
                    type="button"
                    className={styles.exportBtn}
                    onClick={() =>
                      downloadExpensesCsv(filteredExpenses, periodValue)
                    }
                    title="Export visible transactions to CSV"
                  >
                    Export CSV
                  </button>
                )}
                <button
                  type="button"
                  className={styles.addBtn}
                  onClick={() => setShowForm(true)}
                  title="Add expense (shortcut: N)"
                >
                  + Add Expense
                </button>
              </div>
            </div>

            <ExpenseList
              expenses={filteredExpenses}
              availableCategories={availableCategories}
              loading={loading}
              error={error}
              categoryFilter={categoryFilter}
              searchQuery={searchQuery}
              sortBy={sortBy}
              onCategoryFilter={setCategoryFilter}
              onSearchChange={setSearchQuery}
              onSortChange={setSortBy}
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
