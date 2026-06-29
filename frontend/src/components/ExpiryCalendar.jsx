import { useMemo, useState } from 'react'
import {
  buildValidityMonths,
  getDayState,
  parseExpiryDate,
  startOfDay,
} from '../utils/cardExpiry'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const MONTHS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]

function buildMonthCells(year, month, today, expiryDate) {
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const todayStart = startOfDay(today)

  const cells = []
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push({ key: `empty-${year}-${month}-${i}`, empty: true })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day)
    const state = getDayState(date, today, expiryDate)
    const isToday = startOfDay(date).getTime() === todayStart.getTime()
    cells.push({ key: `day-${year}-${month}-${day}`, day, state, isToday })
  }

  return cells
}

export default function ExpiryCalendar({ details }) {
  const expiryDate = parseExpiryDate(details)
  const today = useMemo(() => new Date(), [])

  const validityMonths = useMemo(() => {
    if (!expiryDate) return []
    return buildValidityMonths(today, expiryDate)
  }, [expiryDate, today])

  const [monthIndex, setMonthIndex] = useState(0)

  if (!expiryDate || validityMonths.length === 0) return null

  const safeIndex = Math.min(monthIndex, validityMonths.length - 1)
  const { year, month } = validityMonths[safeIndex]
  const cells = buildMonthCells(year, month, today, expiryDate)

  const canGoPrev = safeIndex > 0
  const canGoNext = safeIndex < validityMonths.length - 1

  return (
    <div className="expiry-calendar">
      <div className="calendar-header">
        <div className="calendar-nav">
          <button
            type="button"
            className="calendar-nav-btn secondary"
            onClick={() => setMonthIndex((index) => Math.max(0, index - 1))}
            disabled={!canGoPrev}
            aria-label="Предыдущий месяц"
          >
            ‹
          </button>
          <span className="calendar-title">
            {MONTHS[month]} {year}
          </span>
          <button
            type="button"
            className="calendar-nav-btn secondary"
            onClick={() => setMonthIndex((index) => Math.min(validityMonths.length - 1, index + 1))}
            disabled={!canGoNext}
            aria-label="Следующий месяц"
          >
            ›
          </button>
        </div>
        <span className="calendar-expiry">
          действует до {expiryDate.toLocaleDateString('ru-RU')}
        </span>
      </div>

      {validityMonths.length > 1 && (
        <p className="calendar-range-hint">
          Месяц {safeIndex + 1} из {validityMonths.length}
        </p>
      )}

      <div className="calendar-weekdays">
        {WEEKDAYS.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <div className="calendar-grid">
        {cells.map((cell) =>
          cell.empty ? (
            <span key={cell.key} className="calendar-cell empty" />
          ) : (
            <span
              key={cell.key}
              className={['calendar-cell', cell.state, cell.isToday ? 'today' : '']
                .filter(Boolean)
                .join(' ')}
            >
              {cell.day}
            </span>
          ),
        )}
      </div>
      <div className="calendar-legend">
        <span className="legend-item">
          <i className="legend-dot today" /> сегодня
        </span>
        <span className="legend-item">
          <i className="legend-dot valid" /> действует
        </span>
        <span className="legend-item">
          <i className="legend-dot critical" /> последние 3 дня
        </span>
      </div>
    </div>
  )
}
