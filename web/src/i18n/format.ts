const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function formatClock(ms: number): string {
  return clock.format(ms);
}
