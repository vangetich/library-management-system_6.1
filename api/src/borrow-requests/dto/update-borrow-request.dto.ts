import { IsIn } from 'class-validator';
import { BORROW_STATUSES } from '../borrow-constants.js';
import type { BorrowStatus } from '../borrow-constants.js';

export class UpdateBorrowRequestDto {
  @IsIn(BORROW_STATUSES)
  status!: BorrowStatus;
}
