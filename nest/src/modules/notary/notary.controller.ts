import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { NotariesService } from './notary.service';
import { Notary } from './notary.entity';

@Controller('notaries')
export class NotariesController {
  constructor(private readonly notariesService: NotariesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Notary>): Promise<Notary> {
    return this.notariesService.create(data);
  }

  @Get()
  findAll(): Promise<Notary[]> {
    return this.notariesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Notary> {
    return this.notariesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Notary>): Promise<Notary> {
    return this.notariesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.notariesService.remove(+id);
  }
}