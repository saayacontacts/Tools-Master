import { ArrowLeftRight, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import {
  calculateCalendarSpan,
  countWeekdays,
  formatNumber,
  parseIsoDateUtc,
  todayIsoDate,
} from './calcUtils';
import { CopySummaryButton, StatTile } from './CalcWidgets';

export default function DateDifferenceCalculatorTool() {
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState(todayIsoDate());
  const [includeEnd, setIncludeEnd] = useState(false);

  const result = useMemo(() => {
    const start = parseIsoDateUtc(startDate);
    const end = parseIsoDateUtc(endDate);
    if (!start || !end) return { error: 'Please select two valid dates.' };

    const adjustedEnd = new Date(end.getTime());
    if (includeEnd) {
      adjustedEnd.setUTCDate(adjustedEnd.getUTCDate() + (end >= start ? 1 : -1));
    }
    const span = calculateCalendarSpan(start, adjustedEnd);
    const weekdays = countWeekdays(start, end, includeEnd);
    const weeks = Math.floor(span.totalDays / 7);
    const remDays = span.totalDays % 7;

    return { span, weekdays, weeks, remDays };
  }, [startDate, endDate, includeEnd]);

  const swapDates = () => {
    setStartDate(endDate);
    setEndDate(startDate);
  };

  const summary =
    'span' in result && result.span && result.weekdays !== undefined
      ? `Date difference (${startDate} to ${endDate}): ${result.span.years}y ${result.span.months}m ${result.span.days}d (${formatNumber(result.span.totalDays, 0)} total days, ${formatNumber(result.weekdays, 0)} weekdays).`
      : '';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <div>
          <label htmlFor="dd-start" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Start Date
          </label>
          <input
            id="dd-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <button
          type="button"
          onClick={swapDates}
          aria-label="Swap dates"
          className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>
        <div>
          <label htmlFor="dd-end" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            End Date
          </label>
          <input
            id="dd-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          checked={includeEnd}
          onChange={(e) => setIncludeEnd(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 accent-navy-900 dark:accent-blue-500"
        />
        Include end date in count (+1 day)
      </label>

      {'error' in result ? (
        <PdfErrorAlert message={result.error!} />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatTile
              highlight
              label="Calendar Duration"
              value={`${result.span.years}y ${result.span.months}m ${result.span.days}d`}
            />
            <StatTile
              label="Total Days"
              value={formatNumber(result.span.totalDays, 0)}
              sublabel={`${formatNumber(result.weeks, 0)} weeks, ${result.remDays} days`}
            />
            <StatTile
              label="Business Weekdays (Mon–Fri)"
              value={formatNumber(result.weekdays, 0)}
              sublabel="Excludes Saturdays & Sundays"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <CopySummaryButton text={summary} />
            <button
              type="button"
              onClick={() => {
                setStartDate('2026-01-01');
                setEndDate(todayIsoDate());
                setIncludeEnd(false);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
