import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat('es-AR').format(value);
}

/** Keeps the stored name intact while making its first visible letter uppercase. */
export function capitalizeFirstLetter(value: string | null | undefined) {
  const text = value?.trim() ?? '';
  if (!text) return '';
  const [first, ...rest] = Array.from(text);
  return `${first.toLocaleUpperCase('es-AR')}${rest.join('')}`;
}
