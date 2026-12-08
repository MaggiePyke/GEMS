// Shows a date like "Dec 8, 2026", in Toronto time.
export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", {
    timeZone: "America/Toronto",
    dateStyle: "medium",
  });
}
