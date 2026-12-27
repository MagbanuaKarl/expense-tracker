"use client";

import { Expense, ExpenseCategory } from "@/types";
import { ExpenseItem } from "./ExpenseItem";
import styles from "./ExpenseList.module.css";

export type ExpenseSort = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

interface ExpenseListProps {
  expenses: Expense[];
  availableCategories: ExpenseCategory[];
  loading: boolean;
  error: string | null;
  categoryFilter: ExpenseCategory | undefined;
  searchQuery: string;
  sortBy: ExpenseSort;
  onCategoryFilter: (cat: ExpenseCategory | undefined) => void;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: ExpenseSort) => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

export function ExpenseList({
  expenses,
  availableCategories,
  loading,
  error,
  categoryFilter,
  searchQuery,
  sortBy,
  onCategoryFilter,
  onSearchChange,
  onSortChange,
  onEdit,
  onDelete,
}: ExpenseListProps) {
  if (loading) {
    return (
      <div className={styles.state} role="status" aria-label="Loading expenses">
        <div className={styles.skeleton} />
        <div className={styles.skeleton} style={{ opacity: 0.6 }} />
        <div className={styles.skeleton} style={{ opacity: 0.3 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.state} role="alert">
        <p className={styles.errorMsg}>{error}</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {(availableCategories.length > 0 || searchQuery) && (
        <div className={styles.toolbar}>
          <input
            type="search"
            className={styles.searchInput}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes or category…"
            aria-label="Search expenses"
          />
          <select
            className={styles.sortSelect}
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as ExpenseSort)}
            aria-label="Sort expenses"
          >
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="amount-desc">Highest amount</option>
            <option value="amount-asc">Lowest amount</option>
          </select>
        </div>
      )}

      {availableCategories.length > 0 && (
        <div className={styles.filters}>
          <button
            type="button"
            className={`${styles.filterChip} ${!categoryFilter ? styles.active : ""}`}
            onClick={() => onCategoryFilter(undefined)}
          >
            All
          </button>
          {availableCategories.map((cat) => (
            <button
              type="button"
              key={cat}
              className={`${styles.filterChip} ${categoryFilter === cat ? styles.active : ""}`}
              onClick={() =>
                onCategoryFilter(categoryFilter === cat ? undefined : cat)
              }
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {expenses.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No expenses found</p>
          <p className={styles.emptySubtitle}>
            {searchQuery
              ? `No expenses matching "${searchQuery}".`
              : categoryFilter
              ? `No ${categoryFilter} expenses for this period.`
              : "Add your first expense to get started (press N)."}
          </p>
        </div>
      ) : (
        <div className={styles.list}>
          {expenses.map((expense) => (
            <ExpenseItem
              key={expense.id}
              expense={expense}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
