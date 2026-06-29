const EXPIRY_PATTERN = /действует\s+(?:по|до)\s+(\d{2})\.(\d{2})\.(\d{4})/i

export function parseExpiryDate(details) {
  if (!details) return null
  const match = details.match(EXPIRY_PATTERN)
  if (!match) return null

  const [, day, month, year] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  date.setHours(23, 59, 59, 999)
  return Number.isNaN(date.getTime()) ? null : date
}

export function startOfDay(date) {
  const value = new Date(date)
  value.setHours(0, 0, 0, 0)
  return value
}

export function daysUntil(date) {
  const today = startOfDay(new Date())
  const target = startOfDay(date)
  return Math.round((target - today) / 86400000)
}

export function sortCardsByExpiry(cards) {
  return [...cards].sort((a, b) => {
    const aExpiry = parseExpiryDate(a.info?.details)
    const bExpiry = parseExpiryDate(b.info?.details)

    if (!aExpiry && !bExpiry) return 0
    if (!aExpiry) return 1
    if (!bExpiry) return -1
    return aExpiry - bExpiry
  })
}

export function daysToExpiryFrom(day, expiryDate) {
  return Math.round((startOfDay(expiryDate) - startOfDay(day)) / 86400000)
}

export function buildValidityMonths(today, expiryDate) {
  const todayStart = startOfDay(today)
  const expiryStart = startOfDay(expiryDate)

  if (daysUntil(expiryDate) < 0) {
    return [{ year: expiryStart.getFullYear(), month: expiryStart.getMonth() }]
  }

  const months = []
  let year = todayStart.getFullYear()
  let month = todayStart.getMonth()
  const endYear = expiryStart.getFullYear()
  const endMonth = expiryStart.getMonth()

  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push({ year, month })
    month += 1
    if (month > 11) {
      month = 0
      year += 1
    }
  }

  return months
}

export function getDayState(dayDate, today, expiryDate) {
  const day = startOfDay(dayDate)
  const todayStart = startOfDay(today)
  const expiryStart = startOfDay(expiryDate)

  if (day < todayStart || day > expiryStart) {
    return 'outside'
  }

  const remaining = daysToExpiryFrom(day, expiryDate)
  const hasArrived = day.getTime() <= todayStart.getTime()
  const inLastThreeDays = remaining <= 2

  if (hasArrived && inLastThreeDays) {
    return 'critical'
  }

  return 'valid'
}

export function getExpiryStatus(expiryDate) {
  if (!expiryDate) return null

  const daysLeft = daysUntil(expiryDate)

  if (daysLeft < 0) {
    return { daysLeft, level: 'expired', message: 'Срок действия проездного истёк' }
  }
  if (daysLeft <= 2) {
    return {
      daysLeft,
      level: 'critical',
      message:
        daysLeft === 0
          ? 'Проездной истекает сегодня!'
          : `Внимание: осталось ${daysLeft + 1} ${pluralDays(daysLeft + 1)} до окончания проездного!`,
    }
  }
  return {
    daysLeft,
    level: 'ok',
    message: `До окончания срока: ${daysLeft} ${pluralDays(daysLeft)}`,
  }
}

function pluralDays(count) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 'день'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'дня'
  return 'дней'
}
