/** Booking rules, shared by the booking page and the Worker. Change them here only. */
export const booking = {
  timeZone: 'America/Los_Angeles',
  /** 0 is Sunday. Monday to Saturday. */
  days: [1, 2, 3, 4, 5, 6],
  /** Local hours. A visit must end by closeHour. */
  openHour: 9,
  closeHour: 18,
  /** Closed every year, as month-day. One-off days off go on Google Calendar as all-day Busy events. */
  closedDates: ['12-25'],
  /** Visit lengths in minutes. Visits start on the hour. */
  durations: [60, 120],
  /** Clear time kept before and after every booked visit. */
  gapMinutes: 60,
  noticeHours: 4,
  daysAhead: 60,
  /** How long a time is held while we wait for the emailed confirmation. */
  holdMinutes: 60,
  needs: [
    { key: 'fix', label: 'Fix something broken' },
    { key: 'improve', label: 'Improve current setup' },
    { key: 'automate', label: 'Automate business workflows' },
    { key: 'care', label: 'Ongoing AI support' },
  ],
  locations: [
    { key: 'office', label: 'San Diego office' },
    { key: 'onsite', label: 'Onsite at my workplace' },
    { key: 'virtual', label: 'Virtual' },
  ],
};
