import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImpiTicketsService } from './impi-ticket.service';
import { ImpiTicketsController } from './impi-ticket.controller';
import { ImpiTicket } from './impi-ticket.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ImpiTicket])],
  controllers: [ImpiTicketsController],
  providers: [ImpiTicketsService],
  exports: [ImpiTicketsService]
})
export class ImpiTicketsModule {}