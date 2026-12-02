import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { db } from '../prisma/db.js';
import { calculateFine } from './fine-calculator.js';
import {
  ALLOWED_TRANSITIONS,
  BORROW_STATUSES,
  FINE_RATE_PER_DAY,
  LOAN_PERIOD_DAYS,
} from './borrow-constants.js';
import type { BorrowStatus } from './borrow-constants.js';
import type { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import type { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto.js';

const ACTIVE: readonly string[] = ['PENDING', 'APPROVED', 'BORROWED'];
const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class BorrowRequestsService {
  /** POST /borrow-requests - the book must be on the caller's reading list. */
  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await db.orm.public.Book.where({ id: dto.bookId }).first();
    if (!book) throw new NotFoundException('Book not found');

    const onList = await db.orm.public.ReadingListItem
      .where({ userId, bookId: dto.bookId })
      .first();
    if (!onList) {
      throw new BadRequestException('Add the book to your reading list first');
    }

    const mine = await db.orm.public.BorrowRequest.where({ userId, bookId: dto.bookId }).all();
    if (mine.some((r) => ACTIVE.includes(r.status))) {
      throw new ConflictException('You already have an active request for this book');
    }

    return db.orm.public.BorrowRequest.create({
      userId,
      bookId: dto.bookId,
      status: 'PENDING',
    });
  }

  async findMine(userId: number) {
    const requests = await db.orm.public.BorrowRequest.where({ userId }).all();
    return requests.sort((a, b) => b.requestedAt.getTime() - a.requestedAt.getTime());
  }

  /** Admin: every request, optionally filtered by status, with book + user names. */
  async findAll(status?: string) {
    if (status && !(BORROW_STATUSES as readonly string[]).includes(status)) {
      throw new BadRequestException(`status must be one of ${BORROW_STATUSES.join(', ')}`);
    }

    const requests = status
      ? await db.orm.public.BorrowRequest.where({ status }).all()
      : await db.orm.public.BorrowRequest.all();
    const [books, users] = await Promise.all([
      db.orm.public.Book.all(),
      db.orm.public.User.all(),
    ]);
    const bookTitle = new Map(books.map((b) => [b.id, b.title]));
    const userEmail = new Map(users.map((u) => [u.id, u.email]));

    return requests
      .sort((a, b) => b.requestedAt.getTime() - a.requestedAt.getTime())
      .map((r) => ({
        ...r,
        bookTitle: bookTitle.get(r.bookId) ?? null,
        userEmail: userEmail.get(r.userId) ?? null,
      }));
  }

  /** PATCH /borrow-requests/:id - librarian only (enforced in the controller). */
  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    const request = await db.orm.public.BorrowRequest.where({ id }).first();
    if (!request) throw new NotFoundException('Borrow request not found');

    const next = dto.status;
    const allowed = ALLOWED_TRANSITIONS[request.status as BorrowStatus] ?? [];
    if (!allowed.includes(next)) {
      throw new BadRequestException(`Cannot change status from ${request.status} to ${next}`);
    }

    const now = new Date();
    let dueDate: Date | null = request.dueDate;
    let returnedAt: Date | null = request.returnedAt;
    let fineAmount: number = request.fineAmount;

    if (next === 'BORROWED') {
      dueDate = new Date(now.getTime() + LOAN_PERIOD_DAYS * DAY_MS);
    }
    if (next === 'RETURNED') {
      if (!dueDate) throw new BadRequestException('Request has no due date');
      returnedAt = now;
      fineAmount = calculateFine(dueDate, now, FINE_RATE_PER_DAY);
    }

    // The only update call the seed file shows is upsert, so we use it keyed on
    // the primary key. If your ORM exposes a plain update, swap it in here.
    return db.orm.public.BorrowRequest.upsert({
      create: {
        userId: request.userId,
        bookId: request.bookId,
        status: next,
        dueDate,
        returnedAt,
        fineAmount,
      },
      update: { status: next, dueDate, returnedAt, fineAmount },
      conflictOn: { id },
    });
  }
}
