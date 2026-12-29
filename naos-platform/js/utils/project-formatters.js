export function formatProjectDate(value) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatProjectTime(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/.exec(value || '');
  if (!match) return '';
  const hour = Number(match[1]);
  const minute = match[2];
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'} WAT`;
}

export function formatProjectSchedule(project) {
  const date = formatProjectDate(project.start_date);
  const time = formatProjectTime(project.start_time);
  if (!date && !time) return 'Date and time to be announced';
  return `${date || 'Date to be announced'} · ${time || 'Time to be announced'}`;
}
