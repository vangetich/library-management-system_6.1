import { Module } from '@nestjs/common';
import { ReadingListController } from './reading-list.controller.js';
import { ReadingListService } from './reading-list.service.js';

@Module({
  controllers: [ReadingListController],
  providers: [ReadingListService],
})
export class ReadingListModule {}
