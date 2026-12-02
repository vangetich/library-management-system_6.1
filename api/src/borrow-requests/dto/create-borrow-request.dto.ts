import { IsInt, Min } from 'class-validator';

export class CreateBorrowRequestDto {
  /** A book that is on the caller's reading list. */
  @IsInt()
  @Min(1)
  bookId!: number;
}
