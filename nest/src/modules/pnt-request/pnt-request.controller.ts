import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { PntRequestsService } from './pnt-request.service';
import { PntRequest } from './pnt-request.entity';

@Controller('pnt-requests')
export class PntRequestsController {
  constructor(private readonly pntRequestsService: PntRequestsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<PntRequest>): Promise<PntRequest> {
    return this.pntRequestsService.create(data);
  }

  @Get()
  findAll(): Promise<PntRequest[]> {
    return this.pntRequestsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<PntRequest> {
    return this.pntRequestsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<PntRequest>): Promise<PntRequest> {
    return this.pntRequestsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.pntRequestsService.remove(+id);
  }
}