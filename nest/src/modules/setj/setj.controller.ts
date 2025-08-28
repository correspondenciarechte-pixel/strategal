import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { SetjService } from './setj.service';
import { Setj } from './setj.entity';

@Controller('setj')
export class SetjController {
  constructor(private readonly setjService: SetjService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Setj>): Promise<Setj> {
    return this.setjService.create(data);
  }

  @Get()
  findAll(): Promise<Setj[]> {
    return this.setjService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Setj> {
    return this.setjService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Setj>): Promise<Setj> {
    return this.setjService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.setjService.remove(+id);
  }
}