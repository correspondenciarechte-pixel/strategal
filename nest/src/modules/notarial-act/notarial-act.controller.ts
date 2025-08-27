import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { NotarialActsService } from './notarial-act.service';
import { NotarialAct } from './notarial-act.entity';

@Controller('notarial-acts')
export class NotarialActsController {
  constructor(private readonly notarialActsService: NotarialActsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<NotarialAct>): Promise<NotarialAct> {
    return this.notarialActsService.create(data);
  }

  @Get()
  findAll(): Promise<NotarialAct[]> {
    return this.notarialActsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<NotarialAct> {
    return this.notarialActsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<NotarialAct>): Promise<NotarialAct> {
    return this.notarialActsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.notarialActsService.remove(+id);
  }
}