"use client";

import { useState, useRef, useEffect } from "react";
import { Expense } from "@/types";
import { formatCurrency, formatExpenseDate } from "@/lib/dateUtils";
import { CATEGORY_META } from "./categoryMeta";
import styles from "./ExpenseItem.module.css";

interface ExpenseItemProps {
  expense: Expense;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

export function ExpenseItem({ expense, onEdit, onDelete }: ExpenseItemProps) {
  const [confirming, setConfirming] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const meta = CATEGORY_META[expense.category];

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleDelete() {
    if (confirming) {
      if (timerRef.current) clearTimeout(timerRef.current);
      onDelete(expense);
    } else {
      setConfirming(true);
      timerRef.current = setTimeout(() => {
        setConfirming(false);
        timerRef.current = null;
      }, 2500);
    }
  }

  return (
    <div className={styles.item}>
      <div
        className={styles.categoryDot}
        style={{ background: meta.color }}
        aria-hidden="true"
      />
      <div className={styles.info}>
        <div className={styles.top}>
          <span className={styles.category}>
            <span aria-hidden="true">{meta.emoji} </span>
            {expense.category}
          </span>
          <span className={styles.amount}>{formatCurrency(expense.amount)}</span>
        </div>
        <div className={styles.bottom}>
          {expense.note && <span className={styles.note}>{expense.note}</span>}
          <span className={styles.date} title={expense.date}>
            {formatExpenseDate(expense.date)}
          </span>
        </div>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.editBtn}
          onClick={() => onEdit(expense)}
          aria-label={`Edit ${expense.category} expense`}
        >
          Edit
        </button>
        <button
          type="button"
          className={`${styles.deleteBtn} ${confirming ? styles.confirming : ""}`}
          onClick={handleDelete}
          aria-label={
            confirming
              ? `Confirm delete ${expense.category} expense`
              : `Delete ${expense.category} expense`
          }
        >
          {confirming ? "Sure?" : "Delete"}
        </button>
      </div>
    </div>
  );
}
