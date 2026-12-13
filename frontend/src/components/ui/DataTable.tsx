import type { ReactNode } from 'react'

type Column<Row> = { key: keyof Row; heading: string; render?(row: Row): ReactNode }

export function DataTable<Row extends { id: string }>({ caption, columns, rows }: {
  caption: string
  columns: Column<Row>[]
  rows: Row[]
}) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-xl border border-border bg-surface" tabIndex={0} role="group" aria-label={caption + ' table'}>
      <table className="w-full min-w-max border-collapse text-left text-caption">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-background">
          <tr>
            {columns.map((column) => (
              <th key={String(column.key)} scope="col" className="px-3 py-3 font-semibold">{column.heading}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td key={String(column.key)} className="px-3 py-3 align-middle">
                  {column.render ? column.render(row) : String(row[column.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
