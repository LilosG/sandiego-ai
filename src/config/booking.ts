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
  /**
   * Card hold policy. The Worker is authoritative and can override the Square
   * environment, application ID, and location ID with environment variables.
   * Application and location IDs are public identifiers, not secrets.
   */
  payment: {
    policyVersion: '2026-12-17-v1',
    cardPlaces: ['onsite', 'virtual'],
    amountsCents: { 60: 5000, 120: 9000 },
    noShowFeeCents: 2500,
    freeCancelHours: 4,
    /** Onsite visits can be moved or cancelled free until this Pacific hour the day before. */
    onsiteCancelHour: 18,
    square: {
      environment: 'production',
      production: {
        applicationId: 'sq0idp-98G-BklNvN_rz3gAcmmCww',
        locationId: 'LJZJ0RM479VNK',
        sdkUrl: 'https://web.squarecdn.com/v1/square.js',
      },
      sandbox: {
        applicationId: 'sandbox-sq0idb-2WVJO1iJpfAaShBfKjjtUA',
        /** Set SQUARE_LOCATION_ID in the Worker environment for sandbox testing. */
        locationId: '',
        sdkUrl: 'https://sandbox.web.squarecdn.com/v1/square.js',
      },
    },
  },
};
