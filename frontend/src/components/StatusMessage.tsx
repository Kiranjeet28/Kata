import type { ReactNode } from 'react'

export function StatusMessage({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <p role={error ? 'alert' : 'status'} className={error
      ? 'rounded-md border border-red-300 bg-red-50 p-3 text-red-900'
      : 'text-slate-600'}>
      {children}
    </p>
  )
}
