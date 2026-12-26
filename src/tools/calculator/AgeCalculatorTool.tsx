import { RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import {
  calculateCalendarSpan,
  formatNumber,
  parseIsoDateUtc,
  todayIsoDate,
} from './calcUtils';
import { CopySummaryButton, StatTile } from './CalcWidgets';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function AgeCalculatorTool() {
  const [dob, setDob] = useState('1998-05-15');
  const [asOf, setAsOf] = useState(todayIsoDate());

  const result = useMemo(() => {
    const start = parseIsoDateUtc(dob);
    const end = parseIsoDateUtc(asOf);
    if (!start || !end) return { error: 'Please enter valid calendar dates.' };
    if (start.getTime() > end.getTime()) {
      return { error: 'Date of birth cannot be later than the "As of" date.' };
    }

    const span = calculateCalendarSpan(start, end);
    const birthWeekday = WEEKDAYS[start.getUTCDay()];
    const totalMonths = span.years * 12 + span.months;
    const totalWeeks = Math.floor(span.totalDays / 7);
    const totalHours = span.totalDays * 24;

    // Next birthday countdown relative to "asOf" date
    let nextYear = end.getUTCFullYear();
    const dobMonth = start.getUTCMonth();
    const dobDay = start.getUTCDate();
    let nextBirthday = new Date(Date.UTC(nextYear, dobMonth, dobDay));
    if (nextBirthday.getUTCMonth() !== dobMonth) {
      // Leap day fallback (Feb 29 -> Feb 28 in non-leap year)
      nextBirthday = new Date(Date.UTC(nextYear, 1, 28));
    }
    if (nextBirthday.getTime() < end.getTime()) {
      nextYear += 1;
      nextBirthday = new Date(Date.UTC(nextYear, dobMonth, dobDay));
      if (nextBirthday.getUTCMonth() !== dobMonth) {
        nextBirthday = new Date(Date.UTC(nextYear, 1, 28));
      }
    }
    const daysToNextBirthday = Math.round((nextBirthday.getTime() - end.getTime()) / 86_400_000);

    return {
      span,
      birthWeekday,
      totalMonths,
      totalWeeks,
      totalHours,
      daysToNextBirthday,
      isBirthdayToday: daysToNextBirthday === 0,
    };
  }, [dob, asOf]);

  const summary =
    'span' in result && result.span
      ? `Age: ${result.span.years} years, ${result.span.months} months, ${result.span.days} days (${formatNumber(result.span.totalDays, 0)} total days). Born on ${result.birthWeekday}. Next birthday in ${result.daysToNextBirthday} days.`
      : '';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="age-dob" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Date of Birth
          </label>
          <input
            id="age-dob"
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="age-asof" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Age As of Date
          </label>
          <input
            id="age-asof"
            type="date"
            value={asOf}
            onChange={(e) => setAsOf(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {'error' in result ? (
        <PdfErrorAlert message={result.error!} />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatTile
              highlight
              label="Exact Age"
              value={`${result.span.years}y ${result.span.months}m ${result.span.days}d`}
              sublabel={`Born on a ${result.birthWeekday}`}
            />
            <StatTile
              label="Total Days Lived"
              value={formatNumber(result.span.totalDays, 0)}
              sublabel={`${formatNumber(result.totalWeeks, 0)} full weeks`}
            />
            <StatTile
              label="Next Birthday"
              value={result.isBirthdayToday ? 'Today!' : `${result.daysToNextBirthday} days`}
              sublabel={`${formatNumber(result.totalMonths, 0)} total months · ${formatNumber(result.totalHours, 0)} hrs`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <CopySummaryButton text={summary} />
            <button
              type="button"
              onClick={() => {
                setDob('1998-05-15');
                setAsOf(todayIsoDate());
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
