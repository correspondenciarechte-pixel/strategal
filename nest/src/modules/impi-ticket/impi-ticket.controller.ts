import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ImpiTicketsService } from './impi-ticket.service';
import { ImpiTicket } from './impi-ticket.entity';

@Controller('impi-tickets')
export class ImpiTicketsController {
  constructor(private readonly impiTicketsService: ImpiTicketsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<ImpiTicket>): Promise<ImpiTicket> {
    return this.impiTicketsService.create(data);
  }

  @Get()
  findAll(): Promise<ImpiTicket[]> {
    return this.impiTicketsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<ImpiTicket> {
    return this.impiTicketsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<ImpiTicket>): Promise<ImpiTicket> {
    return this.impiTicketsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.impiTicketsService.remove(+id);
  }
}