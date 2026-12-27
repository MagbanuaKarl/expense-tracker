"use client";

import { useState, useEffect, useRef } from "react";
import {
  Expense,
  ExpenseCategory,
  ExpenseInput,
  EXPENSE_CATEGORIES,
  isValidCategory,
} from "@/types";
import { todayString } from "@/lib/dateUtils";
import { MAX_AMOUNT } from "../services/expenseService";
import styles from "./ExpenseForm.module.css";

const LAST_CATEGORY_KEY = "ledger_last_category";

interface ExpenseFormProps {
  initialValues?: Expense;
  onSubmit: (
    input: ExpenseInput,
    options?: { keepOpen?: boolean }
  ) => Promise<void>;
  onCancel: () => void;
}

function getDefaultCategory(initial?: Expense): ExpenseCategory {
  if (initial) return initial.category;
  try {
    const saved = window.localStorage.getItem(LAST_CATEGORY_KEY);
    if (saved && isValidCategory(saved)) return saved;
  } catch {
    // Ignore storage errors
  }
  return EXPENSE_CATEGORIES[0];
}

export function ExpenseForm({
  initialValues,
  onSubmit,
  onCancel,
}: ExpenseFormProps) {
  const [amount, setAmount] = useState(
    initialValues ? String(initialValues.amount) : ""
  );
  const [category, setCategory] = useState<ExpenseCategory>(() =>
    getDefaultCategory(initialValues)
  );
  const [note, setNote] = useState(initialValues?.note ?? "");
  const [date, setDate] = useState(initialValues?.date ?? todayString());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  const isEditing = !!initialValues;

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onCancel();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel, submitting]);

  async function saveExpense(keepOpen: boolean) {
    setError(null);

    const parsedAmount = parseFloat(amount);
    if (
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount > MAX_AMOUNT
    ) {
      setError(
        `Please enter a valid amount between ₱0.01 and ₱${MAX_AMOUNT.toLocaleString()}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      try {
        window.localStorage.setItem(LAST_CATEGORY_KEY, category);
      } catch {
        // Ignore storage errors
      }

      await onSubmit(
        {
          amount: parsedAmount,
          category,
          note: note.trim() || undefined,
          date,
        },
        { keepOpen }
      );

      if (keepOpen && !isEditing) {
        setAmount("");
        setNote("");
        amountInputRef.current?.focus();
      }
    } catch {
      setError("Failed to save expense. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await saveExpense(false);
  }

  return (
    <div
      className={styles.overlay}
      onClick={(e) => e.target === e.currentTarget && !submitting && onCancel()}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-form-title"
      >
        <div className={styles.header}>
          <h2 id="expense-form-title" className={styles.title}>
            {isEditing ? "Edit Expense" : "Add Expense"}
          </h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="expense-amount" className={styles.label}>
              Amount
            </label>
            <div className={styles.amountWrapper}>
              <span className={styles.currencySymbol} aria-hidden="true">
                ₱
              </span>
              <input
                ref={amountInputRef}
                id="expense-amount"
                className={styles.amountInput}
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0.01"
                max={MAX_AMOUNT}
                required
                autoFocus
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="expense-category" className={styles.label}>
              Category
            </label>
            <select
              id="expense-category"
              className={styles.select}
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="expense-date" className={styles.label}>
              Date
            </label>
            <input
              id="expense-date"
              className={styles.input}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="expense-note" className={styles.label}>
              Note <span className={styles.optional}>(optional)</span>
            </label>
            <input
              id="expense-note"
              className={styles.input}
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What was this for?"
              maxLength={200}
            />
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>
            {!isEditing && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => saveExpense(true)}
                disabled={submitting}
              >
                Save &amp; Add
              </button>
            )}
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={submitting}
            >
              {submitting
                ? "Saving…"
                : isEditing
                ? "Save Changes"
                : "Add Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
