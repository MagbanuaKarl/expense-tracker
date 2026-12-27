import {
  addWeeks,
  format,
  getDaysInMonth,
  getISOWeek,
  getISOWeekYear,
  isValid,
  parseISO,
  startOfISOWeek,
  subDays,
  subWeeks,
} from "date-fns";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Round a numeric monetary value to 2 decimal places (centavos).
 */
export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Validate a YYYY-MM-DD date string represents a real calendar date.
 */
export function isValidDateString(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const parsed = parseISO(dateStr);
  return isValid(parsed) && format(parsed, "yyyy-MM-dd") === dateStr;
}

/**
 * Convert a YYYY-MM-DD string to month key: "YYYY-MM"
 */
export function dateToMonth(dateStr: string): string {
  return dateStr.slice(0, 7);
}

/**
 * Convert a YYYY-MM-DD string to ISO week key: "YYYY-W##"
 */
export function dateToWeek(dateStr: string): string {
  const date = parseISO(dateStr);
  const week = getISOWeek(date);
  const isoYear = getISOWeekYear(date);
  return `${isoYear}-W${String(week).padStart(2, "0")}`;
}

/**
 * Convert an ISO week key ("YYYY-W##") to the Monday of that ISO week.
 * Jan 4 is always in ISO week 1 by ISO 8601 definition.
 */
function isoWeekKeyToDate(weekKey: string): Date {
  const [year, weekNum] = weekKey.split("-W").map(Number);
  const week1Start = startOfISOWeek(new Date(year, 0, 4));
  return addWeeks(week1Start, weekNum - 1);
}

/**
 * Get current month key: "YYYY-MM"
 */
export function currentMonth(): string {
  return format(new Date(), "yyyy-MM");
}

/**
 * Get current week key: "YYYY-W##"
 */
export function currentWeek(): string {
  return dateToWeek(format(new Date(), "yyyy-MM-dd"));
}

/**
 * Get today as YYYY-MM-DD
 */
export function todayString(): string {
  return format(new Date(), "yyyy-MM-dd");
}

/**
 * Format a YYYY-MM-DD expense date to a friendly label ("Today", "Yesterday", "Mar 15", or "Mar 15, 2024")
 */
export function formatExpenseDate(dateStr: string, now: Date = new Date()): string {
  if (!isValidDateString(dateStr)) return dateStr;
  const today = format(now, "yyyy-MM-dd");
  if (dateStr === today) return "Today";
  const yesterday = format(subDays(now, 1), "yyyy-MM-dd");
  if (dateStr === yesterday) return "Yesterday";

  const parsed = parseISO(dateStr);
  const sameYear = parsed.getFullYear() === now.getFullYear();
  return format(parsed, sameYear ? "MMM d" : "MMM d, yyyy");
}

/**
 * Format a YYYY-MM month string to human readable: "March 2024"
 */
export function formatMonth(monthKey: string): string {
  return format(parseISO(`${monthKey}-01`), "MMMM yyyy");
}

/**
 * Format a YYYY-W## week string to human readable: "Week 12, 2024"
 */
export function formatWeek(weekKey: string): string {
  const [year, week] = weekKey.split("-W");
  return `Week ${week}, ${year}`;
}

/**
 * Get previous month key
 */
export function prevMonth(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return format(new Date(year, month - 2, 1), "yyyy-MM");
}

/**
 * Get next month key
 */
export function nextMonth(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return format(new Date(year, month, 1), "yyyy-MM");
}

/**
 * Get previous ISO week key
 */
export function prevWeek(weekKey: string): string {
  const prev = subWeeks(isoWeekKeyToDate(weekKey), 1);
  return dateToWeek(format(prev, "yyyy-MM-dd"));
}

/**
 * Get next ISO week key
 */
export function nextWeek(weekKey: string): string {
  const next = addWeeks(isoWeekKeyToDate(weekKey), 1);
  return dateToWeek(format(next, "yyyy-MM-dd"));
}

/**
 * Compute how many days have elapsed in the given monthly or weekly period
 * (for computing realistic daily spending averages).
 */
export function daysElapsedInPeriod(
  period: "monthly" | "weekly",
  value: string,
  now: Date = new Date()
): number {
  if (period === "weekly") {
    const curWeek = dateToWeek(format(now, "yyyy-MM-dd"));
    if (value === curWeek) {
      // ISO weekday: Mon=1 .. Sun=7
      const day = now.getDay();
      return day === 0 ? 7 : day;
    }
    return 7;
  }

  const curMonth = format(now, "yyyy-MM");
  if (value === curMonth) {
    return Math.max(1, now.getDate());
  }
  const parsed = parseISO(`${value}-01`);
  return isValid(parsed) ? getDaysInMonth(parsed) : 30;
}

/**
 * Format currency (PHP)
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
