import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthedRequest } from '../auth/auth.guard.js';
import { AddReadingListItemDto } from './dto/add-reading-list-item.dto.js';
import { ReadingListService } from './reading-list.service.js';

@UseGuards(AuthGuard)
@Controller('reading-list')
export class ReadingListController {
  constructor(private readonly service: ReadingListService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.service.list(req.user!.id);
  }

  @Post()
  add(@Req() req: AuthedRequest, @Body() dto: AddReadingListItemDto) {
    return this.service.add(req.user!.id, dto.bookId);
  }
}
