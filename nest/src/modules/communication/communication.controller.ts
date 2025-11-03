import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { CommunicationsService } from './communication.service';
import { Communication } from './communication.entity';

@Controller('communications')
export class CommunicationsController {
  constructor(private readonly communicationsService: CommunicationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Communication>): Promise<Communication> {
    return this.communicationsService.create(data);
  }

  @Get()
  findAll(): Promise<Communication[]> {
    return this.communicationsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Communication> {
    return this.communicationsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Communication>): Promise<Communication> {
    return this.communicationsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.communicationsService.remove(+id);
  }
}