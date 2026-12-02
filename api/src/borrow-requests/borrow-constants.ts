export const BORROW_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'BORROWED',
  'RETURNED',
] as const;

export type BorrowStatus = (typeof BORROW_STATUSES)[number];

export const FINE_RATE_PER_DAY = 5;
export const LOAN_PERIOD_DAYS = 14;

/** Which status changes a librarian may make from each state. */
export const ALLOWED_TRANSITIONS: Record<BorrowStatus, readonly BorrowStatus[]> = {
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: ['BORROWED', 'REJECTED'],
  BORROWED: ['RETURNED'],
  REJECTED: [],
  RETURNED: [],
};
