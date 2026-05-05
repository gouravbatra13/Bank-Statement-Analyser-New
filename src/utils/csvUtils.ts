import { ExtractionResult } from "../types";
import { formatDate } from "../lib/utils";

export function transactionsToCSV(result: ExtractionResult): string {
  const { metadata, transactions } = result;
  const sections: string[] = [];

  // 1. Account Metadata Section
  sections.push("ACCOUNT DETAILS");
  sections.push(`Account Holder,${metadata.accountHolder || ""}`);
  sections.push(`Account Number,${metadata.accountNumber || ""}`);
  sections.push(`Statement Period,${metadata.statementPeriod || ""}`);
  sections.push(`Opening Balance,${metadata.openingBalance || ""}`);
  sections.push(`Closing Balance,${metadata.closingBalance || ""}`);
  sections.push(""); // Empty line separator

  // 1.5. Analysis Summary Section
  const income = transactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
  const expense = transactions.filter(t => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0);

  sections.push("ANALYSIS SUMMARY");
  sections.push(`Total Transactions,${transactions.length}`);
  sections.push(`Total Income,${income}`);
  sections.push(`Total Spending,${expense}`);
  sections.push(`Net Balance,${income - expense}`);
  sections.push(""); // Empty line separator

  // 2. Transactions Table Section
  sections.push("TRANSACTIONS");
  const headers = ["Date", "Description", "Amount", "Category", "Notes"];
  sections.push(headers.join(","));

  const rows = transactions.map(t => [
    formatDate(t.date),
    `"${t.description.replace(/"/g, '""')}"`,
    t.amount,
    t.category,
    `"${(t.notes || "").replace(/"/g, '""')}"`
  ]);

  sections.push(...rows.map(r => r.join(",")));

  return sections.join("\n");
}

export function downloadCSV(csvContent: string, fileName: string = "bank_statement_extract.csv") {
  // Add UTF-8 BOM for Excel compatibility
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", fileName);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
