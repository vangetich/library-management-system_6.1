const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Pure fine calculation. Returns 0 for an on-time (or early) return,
 * otherwise `ratePerDay` for every started day past the due date.
 */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number,
): number {
  if (returnDate.getTime() <= dueDate.getTime()) return 0;
  const daysLate = Math.ceil(
    (returnDate.getTime() - dueDate.getTime()) / MS_PER_DAY,
  );
  return daysLate * ratePerDay;
}
