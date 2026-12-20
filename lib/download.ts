// Helpers to download table data as CSV or Excel from the browser.
type Row = Record<string, any>;

// Cells that start with = + - @ can run as formulas in Excel. Prefix them so they stay plain text.
const safe = (v: any) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

export function toCSV(rows: Row[]): string {
  if (!rows.length) return "";
  const heads = Object.keys(rows[0]);
  const esc = (v: any) => { const s = v === null || v === undefined ? "" : String(safe(v)); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return "\uFEFF" + [heads.map(esc).join(","), ...rows.map(r => heads.map(h => esc(r[h])).join(","))].join("\r\n");  // BOM so Excel reads rupee signs and Telugu names correctly
}
function save(name: string, blob: Blob) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function downloadCSV(name: string, rows: Row[]) { save(`${name}.csv`, new Blob([toCSV(rows)], { type: "text/csv;charset=utf-8" })); }
export async function downloadXLSX(name: string, rows: Row[]) {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = Object.keys(rows[0] || {}).map(k => ({ wch: Math.min(40, Math.max(k.length + 2, ...rows.slice(0, 200).map(r => String(r[k] ?? "").length + 2))) }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.writeFile(wb, `${name}.xlsx`);
}
