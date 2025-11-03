import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { DeedsService } from './deed.service';
import { Deed } from './deed.entity';

@Controller('deeds')
export class DeedsController {
  constructor(private readonly deedsService: DeedsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Deed>): Promise<Deed> {
    return this.deedsService.create(data);
  }

  @Get()
  findAll(): Promise<Deed[]> {
    return this.deedsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Deed> {
    return this.deedsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Deed>): Promise<Deed> {
    return this.deedsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.deedsService.remove(+id);
  }
}