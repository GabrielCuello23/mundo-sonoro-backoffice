import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

type PaginationControlsProps = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  language: string;
  t: (key: string) => string;
  onPageChange: (page: number) => void;
};

function pageRange(page: number, totalPages: number): Array<number | 'ellipsis-left' | 'ellipsis-right'> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((value) => value >= 1 && value <= totalPages).sort((a, b) => a - b);
  const result: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [];
  sorted.forEach((value, index) => {
    const previous = sorted[index - 1];
    if (previous && value - previous > 1) {
      result.push(index === 1 ? 'ellipsis-left' : 'ellipsis-right');
    }
    result.push(value);
  });
  return result;
}

export function PaginationControls({
  page,
  pageSize,
  total,
  totalPages,
  language,
  t,
  onPageChange,
}: PaginationControlsProps) {
  if (total === 0) return null;
  const numberFormat = new Intl.NumberFormat(language);
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const rangeLabel = t('showingRange')
    .replace('{from}', numberFormat.format(first))
    .replace('{to}', numberFormat.format(last))
    .replace('{total}', numberFormat.format(total));

  return (
    <nav className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between" aria-label={t('pagination')}>
      <p className="text-xs text-slate-500">{rangeLabel}</p>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('previousPage')}
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft size={17} />
          </Button>
          {pageRange(page, totalPages).map((item) =>
            typeof item === 'number' ? (
              <Button
                key={item}
                type="button"
                variant={item === page ? 'default' : 'ghost'}
                size="sm"
                aria-label={`${t('page')} ${item}`}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => onPageChange(item)}
              >
                {item}
              </Button>
            ) : (
              <span key={item} className="px-1 text-sm text-slate-400" aria-hidden="true">
                …
              </span>
            ),
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('nextPage')}
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight size={17} />
          </Button>
        </div>
      )}
    </nav>
  );
}
