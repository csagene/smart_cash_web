/**
 * Utilitários de formatação e validação para Moçambique (MZN, NIB, NUIT, telemóvel).
 * Alinhado com `smart_cash_mobile/lib/core/utils/formatters.dart`.
 */

export function formatCurrencyMzn(amount: number, symbol = 'MT'): string {
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const [integerPart, decimalPart] = absAmount.toFixed(2).split('.');

  const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${isNegative ? '-' : ''}${grouped},${decimalPart} ${symbol}`;
}

export function formatCompactMzn(amount: number, symbol = 'MT'): string {
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(2).replace('.', ',')} M ${symbol}`;
  }
  if (amount >= 1_000) {
    return `${(amount / 1_000).toFixed(1).replace('.', ',')} mil ${symbol}`;
  }
  return formatCurrencyMzn(amount, symbol);
}

export function formatPercent(ratio: number, decimals = 1): string {
  return `${(ratio * 100).toFixed(decimals).replace('.', ',')}%`;
}

export function formatShortDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  return `${formatShortDate(d)} às ${hour}:${minute}`;
}

export function isValidNuit(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length === 9;
}

export function isValidNib(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length === 21;
}

export function isValidMozambiquePhone(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return (
    (digits.length === 9 && digits.startsWith('8')) ||
    (digits.length === 12 && digits.startsWith('2588'))
  );
}
