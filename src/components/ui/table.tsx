import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Table({ className, ...props }: HTMLAttributes<HTMLTableElement>) { return <div className="w-full overflow-x-auto"><table className={cn('w-full text-left text-sm', className)} {...props} /></div>; }
export function THead({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) { return <thead className={cn('border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-white/10', className)} {...props} />; }
export function TBody({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) { return <tbody className={cn('divide-y divide-slate-100 dark:divide-white/10', className)} {...props} />; }
export function TR({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) { return <tr className={cn('transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50', className)} {...props} />; }
export function TH({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) { return <th className={cn('px-5 py-3 font-medium', className)} {...props} />; }
export function TD({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) { return <td className={cn('px-5 py-4 text-slate-700 dark:text-slate-300', className)} {...props} />; }
