import {
  addWeeks,
  format,
  getISOWeek,
  getISOWeekYear,
  parseISO,
  startOfISOWeek,
  subWeeks,
} from "date-fns";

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
