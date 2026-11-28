/** Relative time ("3 minutes ago") for feeds, orders, notifications. */
export function timeAgo(input: string | Date | number): string {
  const then = new Date(input).getTime()
  if (Number.isNaN(then)) return ''
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000))
  const units: [number, string][] = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
    [7, 'day'],
    [4.35, 'week'],
    [12, 'month'],
    [Number.POSITIVE_INFINITY, 'year']
  ]
  let value = seconds
  let label = 'second'
  for (const [step, name] of units) {
    if (value < step) {
      label = name
      break
    }
    value = Math.floor(value / step)
    label = name
  }
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  return rtf.format(-value, label as Intl.RelativeTimeFormatUnit)
}

export function formatDate(input: string | Date | number, opts?: Intl.DateTimeFormatOptions): string {
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', opts ?? { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatDateTime(input: string | Date | number): string {
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}
