import { cn } from '@/lib/utils'
import { panelClass } from '@/components/app/ui'

/** Pieces the admin dashboard's tabs share. */

const th = 'px-3 py-2 text-left text-[12px] font-semibold text-bk-muted'
const td = 'px-3 py-2.5 align-middle'
const num = 'text-right tabular-nums'

export const number = n => new Intl.NumberFormat().format(n || 0)
export const plural = (n, one, many = `${one}s`) => `${number(n)} ${n === 1 ? one : many}`

export function Card({ title, description, action, className = '', children }) {
  return (
    // min-w-0: in a grid, a card would otherwise grow to its table's width instead of letting the table scroll.
    <section className={cn(panelClass, 'min-w-0 p-5 sm:p-6', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bk-display text-[18px] font-bold tracking-[-0.03em]">{title}</h2>
          {description && <p className="mt-1 text-[13px] text-bk-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

/** A table in a card, as on API & usage: `columns` are { label, value(row), num? }. */
export function Table({ columns, rows, empty, minWidth = 'min-w-[640px]' }) {
  if (!rows.length) return <p className="text-[13px] text-bk-muted">{empty}</p>
  return (
    <div className="-mx-3 overflow-x-auto">
      <table className={cn('w-full text-[13px]', minWidth)}>
        <thead><tr>{columns.map(c => <th key={c.label} scope="col" className={cn(th, c.num && 'text-right')}>{c.label}</th>)}</tr></thead>
        <tbody className="divide-y divide-bk-line">
          {rows.map((r, i) => <tr key={i}>{columns.map(c => <td key={c.label} className={cn(td, c.num && num, c.strong && 'font-semibold')}>{c.value(r)}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  )
}
