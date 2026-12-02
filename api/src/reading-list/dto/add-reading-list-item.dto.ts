import { IsInt, Min } from 'class-validator';

export class AddReadingListItemDto {
  @IsInt()
  @Min(1)
  bookId!: number;
}
