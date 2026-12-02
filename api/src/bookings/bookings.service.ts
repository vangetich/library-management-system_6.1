import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { db } from '../prisma/db.js';
import type { CreateBookingDto } from './dto/create-booking.dto.js';

@Injectable()
export class BookingsService {
  listSpaces() {
    return db.orm.public.Space.all();
  }

  /**
   * POST /bookings - server-side conflict check.
   *
   * Two ranges overlap when each starts before the other ends. This is the
   * equivalent of a `findFirst` on CONFIRMED bookings for the same space, done
   * inside a transaction before the insert. Only equality filters are used in
   * the query itself (the overlap test runs in code); swap in the ORM's
   * range operators here if you want the database to do the comparison.
   *
   * Note: without a database exclusion constraint, two truly simultaneous
   * requests could still both pass the check.
   */
  async create(userId: number, dto: CreateBookingDto) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);
    if (end.getTime() <= start.getTime()) {
      throw new BadRequestException('endTime must be after startTime');
    }
    if (start.getTime() < Date.now()) {
      throw new BadRequestException('startTime must be in the future');
    }

    return db.transaction(async (tx) => {
      const space = await tx.orm.public.Space.where({ id: dto.spaceId }).first();
      if (!space) throw new NotFoundException('Space not found');

      const confirmed = await tx.orm.public.Booking
        .where({ spaceId: dto.spaceId, status: 'CONFIRMED' })
        .all();
      const conflict = confirmed.find(
        (b) =>
          b.startTime.getTime() < end.getTime() &&
          b.endTime.getTime() > start.getTime(),
      );
      if (conflict) {
        throw new ConflictException('This space is already booked for that time');
      }

      return tx.orm.public.Booking.create({
        userId,
        spaceId: dto.spaceId,
        startTime: start,
        endTime: end,
        status: 'CONFIRMED',
      });
    });
  }

  async findMine(userId: number) {
    const bookings = await db.orm.public.Booking.where({ userId }).all();
    return bookings.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }

  /** Admin: every booking with space name and user email. */
  async findAll() {
    const [bookings, spaces, users] = await Promise.all([
      db.orm.public.Booking.all(),
      db.orm.public.Space.all(),
      db.orm.public.User.all(),
    ]);
    const spaceName = new Map(spaces.map((s) => [s.id, s.name]));
    const userEmail = new Map(users.map((u) => [u.id, u.email]));

    return bookings
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
      .map((b) => ({
        ...b,
        spaceName: spaceName.get(b.spaceId) ?? null,
        userEmail: userEmail.get(b.userId) ?? null,
      }));
  }
}
