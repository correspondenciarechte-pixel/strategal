import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { AppealsService } from './appeal.service';
import { Appeal } from './appeal.entity';

@Controller('appeals')
export class AppealsController {
  constructor(private readonly appealsService: AppealsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Appeal>): Promise<Appeal> {
    return this.appealsService.create(data);
  }

  @Get()
  findAll(): Promise<Appeal[]> {
    return this.appealsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Appeal> {
    return this.appealsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Appeal>): Promise<Appeal> {
    return this.appealsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.appealsService.remove(+id);
  }
}