// Use actual instants for local 9–5 hours, including on 23/25-hour days.
// 'busy' is authoritative. Public labels are never used to infer free time.
export function openings(week, minutes, now = Date.now()) {
  const duration = minutes * 60000;
  if (![15, 30, 45, 60].includes(minutes)) throw new RangeError('Meeting length');
  const step = Math.min(duration, 1800000);
  const hour = new Intl.DateTimeFormat('en-US', {
    timeZone: week.timeZone,
    hour: 'numeric',
    hourCycle: 'h23',
  });
  return week.days.slice(1).map(day => {
    const slots = [];
    for (let from = day.start; from + duration <= day.end; from += step) {
      const to = from + duration;
      if (from <= now || Number(hour.format(from)) < 9 || Number(hour.format(to - 1)) >= 17) continue;
      if (day.busy.some(item => item.from < to && item.to > from)) continue;
      slots.push({ from, to });
    }
    return { ...day, slots };
  });
}

export function showSlot({ from, to }, zone) {
  const date = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
    timeZone: zone,
  });
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: zone });
  return { day: date.format(from), start: time.format(from), range: time.formatRange(from, to) };
}

export function invitation(slot, zone, compare = zone) {
  const describe = tz => {
    const { day, range } = showSlot(slot, tz);
    return day + ' from ' + range + ' (' + tz.replaceAll('_', ' ') + ')';
  };
  const text =
    'Hi Colin,\n\nWould you be free on ' +
    describe(zone) +
    '?' +
    (zone === compare ? '' : '\nThat would be ' + describe(compare) + ' for me.');
  return 'mailto:colin@ches.dev?subject=Meeting%20request&body=' + encodeURIComponent(text);
}
