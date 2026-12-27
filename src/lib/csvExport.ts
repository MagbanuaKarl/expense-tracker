import { Expense } from "@/types";

function escapeCsvCell(value: string | number): string {
  let str = String(value);
  // Prevent CSV formula injection in spreadsheet apps (Excel / Sheets)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function expensesToCsv(expenses: Expense[]): string {
  const header = ["Date", "Category", "Amount (PHP)", "Note"];
  const rows = expenses.map((e) => [
    escapeCsvCell(e.date),
    escapeCsvCell(e.category),
    escapeCsvCell(e.amount.toFixed(2)),
    escapeCsvCell(e.note ?? ""),
  ]);

  return [header.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
}

export function downloadExpensesCsv(expenses: Expense[], periodValue: string): void {
  const csv = expensesToCsv(expenses);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ledger-expenses-${periodValue}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
