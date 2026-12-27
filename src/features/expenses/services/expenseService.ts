import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  Expense,
  ExpenseInput,
  ExpenseCategory,
  isValidCategory,
} from "@/types";
import {
  dateToMonth,
  dateToWeek,
  isValidDateString,
  roundCurrency,
} from "@/lib/dateUtils";

const COLLECTION = "expenses";
export const MAX_AMOUNT = 1_000_000_000;
export const MAX_NOTE_LENGTH = 200;

export function validateExpenseInput(
  input: Partial<ExpenseInput>,
  { requireAll }: { requireAll: boolean }
): void {
  if (requireAll || input.category !== undefined) {
    if (!input.category || !isValidCategory(input.category)) {
      throw new Error(`Invalid category: ${String(input.category)}`);
    }
  }
  if (requireAll || input.amount !== undefined) {
    if (
      typeof input.amount !== "number" ||
      !Number.isFinite(input.amount) ||
      input.amount <= 0 ||
      input.amount > MAX_AMOUNT
    ) {
      throw new Error(`Amount must be between 0.01 and ${MAX_AMOUNT.toLocaleString()}`);
    }
  }
  if (requireAll || input.date !== undefined) {
    if (!input.date || !isValidDateString(input.date)) {
      throw new Error("Date must be a valid YYYY-MM-DD date");
    }
  }
  if (input.note !== undefined && input.note.length > MAX_NOTE_LENGTH) {
    throw new Error(`Note must be at most ${MAX_NOTE_LENGTH} characters`);
  }
}

function toExpense(id: string, data: Record<string, unknown>): Expense {
  const category = data.category as string;
  if (!isValidCategory(category)) {
    throw new Error(`Invalid category in Firestore: ${category}`);
  }
  return {
    id,
    userId: data.userId as string,
    amount: data.amount as number,
    category: category as ExpenseCategory,
    note: (data.note as string) || undefined,
    date: data.date as string,
    createdAt: (data.createdAt as Timestamp)?.toDate() ?? new Date(),
    month: data.month as string,
    week: data.week as string,
  };
}

export async function createExpense(
  userId: string,
  input: ExpenseInput
): Promise<Expense> {
  validateExpenseInput(input, { requireAll: true });

  const cleanAmount = roundCurrency(input.amount);
  const cleanNote = input.note?.trim() ?? "";
  const month = dateToMonth(input.date);
  const week = dateToWeek(input.date);

  const data = {
    userId,
    amount: cleanAmount,
    category: input.category,
    note: cleanNote,
    date: input.date,
    month,
    week,
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, COLLECTION), data);
  return {
    id: ref.id,
    userId,
    amount: cleanAmount,
    category: input.category,
    note: cleanNote || undefined,
    date: input.date,
    month,
    week,
    createdAt: new Date(),
  };
}

export async function updateExpense(
  expenseId: string,
  input: Partial<ExpenseInput>
): Promise<void> {
  validateExpenseInput(input, { requireAll: false });

  const updates: Record<string, unknown> = {};

  if (input.amount !== undefined) updates.amount = roundCurrency(input.amount);
  if (input.category !== undefined) updates.category = input.category;
  if ("note" in input) updates.note = input.note?.trim() ?? "";
  if (input.date !== undefined) {
    updates.date = input.date;
    updates.month = dateToMonth(input.date);
    updates.week = dateToWeek(input.date);
  }

  const ref = doc(db, COLLECTION, expenseId);
  await updateDoc(ref, updates);
}

export async function deleteExpense(expenseId: string): Promise<void> {
  const ref = doc(db, COLLECTION, expenseId);
  await deleteDoc(ref);
}

export async function getExpensesByMonth(
  userId: string,
  month: string
): Promise<Expense[]> {
  const q = query(
    collection(db, COLLECTION),
    where("userId", "==", userId),
    where("month", "==", month),
    orderBy("date", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) =>
    toExpense(d.id, d.data() as Record<string, unknown>)
  );
}

export async function getExpensesByWeek(
  userId: string,
  week: string
): Promise<Expense[]> {
  const q = query(
    collection(db, COLLECTION),
    where("userId", "==", userId),
    where("week", "==", week),
    orderBy("date", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) =>
    toExpense(d.id, d.data() as Record<string, unknown>)
  );
}
