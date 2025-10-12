import { Module } from '@nestjs/common';
import { CompostingService } from './composting.service';
import { CompostingController } from './composting.controller';

@Module({
  providers: [CompostingService],
  controllers: [CompostingController],
})
export class CompostingModule {}
