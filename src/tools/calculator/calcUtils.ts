export interface CurrencyOption {
  code: string;
  symbol: string;
  locale: string;
  label: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  { code: 'USD', symbol: '$', locale: 'en-US', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', locale: 'en-IE', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
];

export function formatMoney(amount: number, currencyCode = 'INR'): string {
  const cur = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(cur.locale, {
    style: 'currency',
    currency: cur.code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

export function parseIsoDateUtc(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return null;
  }
  return date;
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysInMonthUtc(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

export interface CalendarSpan {
  years: number;
  months: number;
  days: number;
  totalDays: number;
}

export function calculateCalendarSpan(start: Date, end: Date): CalendarSpan {
  const from = start.getTime() <= end.getTime() ? start : end;
  const to = start.getTime() <= end.getTime() ? end : start;

  let years = to.getUTCFullYear() - from.getUTCFullYear();
  let months = to.getUTCMonth() - from.getUTCMonth();
  let days = to.getUTCDate() - from.getUTCDate();

  if (days < 0) {
    months -= 1;
    const prevMonthYear = to.getUTCMonth() === 0 ? to.getUTCFullYear() - 1 : to.getUTCFullYear();
    const prevMonthIndex = to.getUTCMonth() === 0 ? 11 : to.getUTCMonth() - 1;
    days += daysInMonthUtc(prevMonthYear, prevMonthIndex);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.round((to.getTime() - from.getTime()) / 86_400_000);
  return { years, months, days, totalDays };
}

export function countWeekdays(start: Date, end: Date, includeEnd: boolean): number {
  const from = new Date((start.getTime() <= end.getTime() ? start : end).getTime());
  const to = new Date((start.getTime() <= end.getTime() ? end : start).getTime());
  if (!includeEnd) {
    to.setUTCDate(to.getUTCDate() - 1);
  }
  if (from > to) return 0;

  let count = 0;
  const totalInclusiveDays = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;
  const fullWeeks = Math.floor(totalInclusiveDays / 7);
  count += fullWeeks * 5;

  const remainder = totalInclusiveDays % 7;
  const startDow = from.getUTCDay();
  for (let i = 0; i < remainder; i++) {
    const dow = (startDow + i) % 7;
    if (dow !== 0 && dow !== 6) count++;
  }
  return count;
}

export function computeEmi(principal: number, annualRatePct: number, months: number): {
  emi: number;
  totalInterest: number;
  totalPayment: number;
  schedule: { year: number; principalPaid: number; interestPaid: number; balance: number }[];
} {
  if (principal <= 0 || months <= 0) {
    return { emi: 0, totalInterest: 0, totalPayment: 0, schedule: [] };
  }
  const r = annualRatePct / 12 / 100;
  const emi =
    r === 0
      ? principal / months
      : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);

  let balance = principal;
  let totalInterest = 0;
  const schedule: { year: number; principalPaid: number; interestPaid: number; balance: number }[] = [];

  for (let m = 1; m <= months; m++) {
    const interest = balance * r;
    const principalPart = Math.min(balance, emi - interest);
    balance = Math.max(0, balance - principalPart);
    totalInterest += interest;

    const yearIndex = Math.ceil(m / 12) - 1;
    if (!schedule[yearIndex]) {
      schedule[yearIndex] = { year: yearIndex + 1, principalPaid: 0, interestPaid: 0, balance: 0 };
    }
    schedule[yearIndex].principalPaid += principalPart;
    schedule[yearIndex].interestPaid += interest;
    schedule[yearIndex].balance = balance;
  }

  return {
    emi,
    totalInterest,
    totalPayment: principal + totalInterest,
    schedule,
  };
}

export function computeCompoundInterest(
  principal: number,
  annualRatePct: number,
  years: number,
  compoundsPerYear: number,
  monthlyContribution = 0
): {
  finalBalance: number;
  totalContributed: number;
  totalInterest: number;
  rows: { year: number; contributed: number; interest: number; balance: number }[];
} {
  const r = annualRatePct / 100;
  const totalMonths = Math.max(0, Math.round(years * 12));
  const effMonthlyRate = r === 0 ? 0 : Math.pow(1 + r / compoundsPerYear, compoundsPerYear / 12) - 1;

  let balance = Math.max(0, principal);
  let contributed = Math.max(0, principal);
  const rows: { year: number; contributed: number; interest: number; balance: number }[] = [];

  for (let m = 1; m <= totalMonths; m++) {
    balance = balance * (1 + effMonthlyRate) + Math.max(0, monthlyContribution);
    contributed += Math.max(0, monthlyContribution);
    if (m % 12 === 0 || m === totalMonths) {
      rows.push({
        year: Math.ceil(m / 12),
        contributed,
        interest: balance - contributed,
        balance,
      });
    }
  }

  return {
    finalBalance: balance,
    totalContributed: contributed,
    totalInterest: balance - contributed,
    rows,
  };
}

export function computeGst(amount: number, ratePct: number, inclusive: boolean) {
  const safeAmount = Math.max(0, amount);
  const safeRate = Math.max(0, ratePct);
  if (inclusive) {
    const base = safeAmount / (1 + safeRate / 100);
    const gst = safeAmount - base;
    return { base, gst, cgst: gst / 2, sgst: gst / 2, total: safeAmount };
  }
  const gst = (safeAmount * safeRate) / 100;
  return { base: safeAmount, gst, cgst: gst / 2, sgst: gst / 2, total: safeAmount + gst };
}
