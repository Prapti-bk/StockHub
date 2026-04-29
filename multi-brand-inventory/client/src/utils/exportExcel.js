import * as XLSX from 'xlsx'

/**
 * Download data as a .xlsx file.
 * @param {string}   filename  - e.g. 'Inventory_2024-01-15'
 * @param {string}   sheetName - worksheet tab name
 * @param {object[]} rows      - array of plain objects (keys become column headers)
 */
export function exportToExcel(filename, sheetName, rows) {
  if (!rows?.length) return

  const worksheet  = XLSX.utils.json_to_sheet(rows)
  const workbook   = XLSX.utils.book_new()

  // Auto-fit column widths based on content
  const colWidths = Object.keys(rows[0]).map(key => {
    const maxLen = Math.max(
      key.length,
      ...rows.map(r => String(r[key] ?? '').length)
    )
    return { wch: Math.min(maxLen + 2, 50) }
  })
  worksheet['!cols'] = colWidths

  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)

  const date = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(workbook, `${filename}_${date}.xlsx`)
}
