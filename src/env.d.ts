interface Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  Square?: { payments: (applicationId: string, locationId: string) => any };
}
