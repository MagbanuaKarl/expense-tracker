import { format, subDays } from "date-fns";
import { Expense } from "@/types";
import { dateToMonth, dateToWeek } from "@/lib/dateUtils";

function createSeedExpenses(now: Date = new Date()): Expense[] {
  const samples: Array<{
    daysAgo: number;
    amount: number;
    category: Expense["category"];
    note: string;
  }> = [
    { daysAgo: 0, amount: 245, category: "Food", note: "Lunch & iced coffee" },
    { daysAgo: 0, amount: 180, category: "Transportation", note: "Grab ride to office" },
    { daysAgo: 1, amount: 2450, category: "Food", note: "Weekly groceries" },
    { daysAgo: 2, amount: 3200, category: "Utilities", note: "Meralco electricity bill" },
    { daysAgo: 3, amount: 549, category: "Subscriptions", note: "Streaming & cloud storage" },
    { daysAgo: 4, amount: 12000, category: "Housing", note: "Monthly apartment rent" },
    { daysAgo: 5, amount: 5000, category: "Savings", note: "Emergency fund transfer" },
    { daysAgo: 6, amount: 1250, category: "Entertainment", note: "Movie night & dinner" },
  ];

  // Clamp daysAgo so seeded expenses stay within the current month
  const dayOfMonth = now.getDate();

  return samples.map((item, idx) => {
    const safeDaysAgo = Math.min(item.daysAgo, Math.max(0, dayOfMonth - 1));
    const dateStr = format(subDays(now, safeDaysAgo), "yyyy-MM-dd");
    return {
      id: `demo-seed-${idx + 1}`,
      userId: "demo",
      amount: item.amount,
      category: item.category,
      note: item.note,
      date: dateStr,
      createdAt: subDays(now, safeDaysAgo),
      month: dateToMonth(dateStr),
      week: dateToWeek(dateStr),
    };
  });
}

let demoExpenseStore: Expense[] | null = null;

export function getDemoExpenseStore(): Expense[] {
  if (demoExpenseStore === null) {
    demoExpenseStore = createSeedExpenses();
  }
  return demoExpenseStore;
}

export function resetDemoExpenses(): void {
  demoExpenseStore = null;
}
