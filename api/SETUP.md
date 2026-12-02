# Setup

## 1. Place the files
Copy `src/` into your API's `src/`, merging with what exists.
- `src/prisma/contract.prisma` is a FULL replacement of your current schema (existing models unchanged). Put it wherever your current `contract.prisma` lives.
- `src/app.module.ts` and `src/main.ts` are full replacements (new modules, ValidationPipe, CORS).

## 2. Install validation deps
    npm install class-validator class-transformer

## 3. Regenerate the contract and migrate
    npx prisma contract emit
    npx prisma migrate dev --name borrow_booking_admin
(Use whichever migrate command your project's scripts define.)

## 4. Seed a librarian, a member and a space
Add to the transaction in `seed.ts`, before `return { ... }`:

    await tx.orm.public.User.upsert({
      create: { email: 'librarian@example.com', username: 'librarian', name: 'Head Librarian', role: 'LIBRARIAN' },
      update: { role: 'LIBRARIAN' },
      conflictOn: { email: 'librarian@example.com' },
    });
    await tx.orm.public.Space.upsert({
      create: { name: 'Study Room A', capacity: 6 },
      update: { capacity: 6 },
      conflictOn: { name: 'Study Room A' },
    });

## 5. Try it
Auth is the `x-user-id` header (demo only). Member = the seeded reader, librarian = the new user.

    curl -X POST localhost:3000/reading-list -H 'x-user-id: 1' -H 'content-type: application/json' -d '{"bookId":1}'
    curl -X POST localhost:3000/borrow-requests -H 'x-user-id: 1' -H 'content-type: application/json' -d '{"bookId":1}'
    curl localhost:3000/borrow-requests -H 'x-user-id: 2'                      # librarian list
    curl -X PATCH localhost:3000/borrow-requests/1 -H 'x-user-id: 2' -H 'content-type: application/json' -d '{"status":"APPROVED"}'
    # then BORROWED, then RETURNED (fine is computed on RETURNED)
    curl -X POST localhost:3000/bookings -H 'x-user-id: 1' -H 'content-type: application/json' \
      -d '{"spaceId":1,"startTime":"2026-12-10T10:00:00Z","endTime":"2026-12-10T11:00:00Z"}'
    # repeat the same call -> 409 Conflict

## 6. Test
    npx jest fine-calculator
