"use client";

import { useState, useEffect, useCallback } from "react";
import { Expense, ExpenseInput, ExpenseFilters } from "@/types";
import {
  createExpense,
  updateExpense,
  deleteExpense,
  getExpensesByMonth,
  getExpensesByWeek,
} from "../services/expenseService";
import { getDemoExpenseStore } from "../services/demoExpenses";
import { dateToMonth, dateToWeek, roundCurrency } from "@/lib/dateUtils";

interface UseExpensesResult {
  expenses: Expense[];
  loading: boolean;
  error: string | null;
  addExpense: (input: ExpenseInput) => Promise<Expense | null>;
  editExpense: (id: string, input: Partial<ExpenseInput>) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  refresh: () => void;
}

function matchesPeriod(
  expense: Pick<Expense, "month" | "week">,
  period: ExpenseFilters["period"],
  value: string
): boolean {
  return period === "monthly" ? expense.month === value : expense.week === value;
}

function sortByDateDesc(list: Expense[]): Expense[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date));
}

function filterDemoExpenses(
  data: Expense[],
  filters: ExpenseFilters
): Expense[] {
  const inPeriod = data.filter((e) =>
    matchesPeriod(e, filters.period, filters.value)
  );

  const filtered = filters.category
    ? inPeriod.filter((e) => e.category === filters.category)
    : inPeriod;

  return sortByDateDesc(filtered);
}

function makeDemoExpense(input: ExpenseInput): Expense {
  const now = new Date();
  return {
    id: `demo-${Math.random().toString(36).slice(2)}-${Date.now()}`,
    userId: "demo",
    amount: roundCurrency(input.amount),
    category: input.category,
    note: input.note?.trim() || undefined,
    date: input.date,
    createdAt: now,
    month: dateToMonth(input.date),
    week: dateToWeek(input.date),
  };
}

export function useExpenses(
  userId: string | null,
  filters: ExpenseFilters
): UseExpensesResult {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const { period, value, category } = filters;

  useEffect(() => {
    if (!userId) {
      setExpenses([]);
      setLoading(false);
      return;
    }

    const activeUserId = userId;

    let cancelled = false;
    setLoading(true);
    setError(null);

    async function fetchExpenses() {
      try {
        let data: Expense[] = [];

        if (activeUserId === "demo") {
          data = filterDemoExpenses(getDemoExpenseStore(), {
            period,
            value,
            category,
          });
        } else {
          const source =
            period === "monthly"
              ? await getExpensesByMonth(activeUserId, value)
              : await getExpensesByWeek(activeUserId, value);

          data = category
            ? source.filter((e) => e.category === category)
            : source;
        }

        if (!cancelled) {
          setExpenses(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError("Failed to load expenses.");
          console.error(err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchExpenses();
    return () => {
      cancelled = true;
    };
  }, [userId, period, value, category, tick]);

  const addExpense = useCallback(
    async (input: ExpenseInput): Promise<Expense | null> => {
      if (!userId) return null;

      let created: Expense;
      if (userId === "demo") {
        created = makeDemoExpense(input);
        getDemoExpenseStore().unshift(created);
      } else {
        created = await createExpense(userId, input);
      }

      if (
        matchesPeriod(created, period, value) &&
        (!category || created.category === category)
      ) {
        setExpenses((prev) => sortByDateDesc([created, ...prev]));
      }

      return created;
    },
    [userId, period, value, category]
  );

  const editExpense = useCallback(
    async (id: string, input: Partial<ExpenseInput>) => {
      if (!userId) return;

      const applyPatch = (item: Expense): Expense => ({
        ...item,
        amount:
          input.amount !== undefined
            ? roundCurrency(input.amount)
            : item.amount,
        category: input.category ?? item.category,
        note:
          "note" in input ? input.note?.trim() || undefined : item.note,
        date: input.date ?? item.date,
        month: input.date ? dateToMonth(input.date) : item.month,
        week: input.date ? dateToWeek(input.date) : item.week,
      });

      if (userId === "demo") {
        const store = getDemoExpenseStore();
        const idx = store.findIndex((e) => e.id === id);
        if (idx < 0) return;
        store[idx] = applyPatch(store[idx]);
      } else {
        await updateExpense(id, input);
      }

      setExpenses((prev) => {
        const updatedList = prev
          .map((e) => (e.id === id ? applyPatch(e) : e))
          .filter(
            (e) =>
              matchesPeriod(e, period, value) &&
              (!category || e.category === category)
          );
        return sortByDateDesc(updatedList);
      });
    },
    [userId, period, value, category]
  );

  const removeExpense = useCallback(
    async (id: string) => {
      if (userId === "demo") {
        const store = getDemoExpenseStore();
        const idx = store.findIndex((e) => e.id === id);
        if (idx >= 0) {
          store.splice(idx, 1);
          setExpenses((prev) => prev.filter((e) => e.id !== id));
        }
        return;
      }

      await deleteExpense(id);
      setExpenses((prev) => prev.filter((e) => e.id !== id));
    },
    [userId]
  );

  return { expenses, loading, error, addExpense, editExpense, removeExpense, refresh };
}
