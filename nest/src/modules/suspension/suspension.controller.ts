import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { SuspensionsService } from './suspension.service';
import { Suspension } from './suspension.entity';

@Controller('suspensions')
export class SuspensionsController {
  constructor(private readonly suspensionsService: SuspensionsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Suspension>): Promise<Suspension> {
    return this.suspensionsService.create(data);
  }

  @Get()
  findAll(): Promise<Suspension[]> {
    return this.suspensionsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Suspension> {
    return this.suspensionsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Suspension>): Promise<Suspension> {
    return this.suspensionsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.suspensionsService.remove(+id);
  }
}