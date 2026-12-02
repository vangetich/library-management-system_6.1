import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db.js';

@Injectable()
export class ReadingListService {
  async add(userId: number, bookId: number) {
    const book = await db.orm.public.Book.where({ id: bookId }).first();
    if (!book) throw new NotFoundException('Book not found');

    const existing = await db.orm.public.ReadingListItem.where({ userId, bookId }).first();
    return existing ?? db.orm.public.ReadingListItem.create({ userId, bookId });
  }

  async list(userId: number) {
    const items = await db.orm.public.ReadingListItem.where({ userId }).all();
    const books = await db.orm.public.Book.all();
    const byId = new Map(books.map((b) => [b.id, b]));
    return items.map((item) => ({ ...item, book: byId.get(item.bookId) ?? null }));
  }
}
