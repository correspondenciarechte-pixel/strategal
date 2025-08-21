import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { NotarialTermsService } from './notarial-term.service';
import { NotarialTerm } from './notarial-term.entity';

@Controller('notarial-terms')
export class NotarialTermsController {
  constructor(private readonly notarialTermsService: NotarialTermsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<NotarialTerm>): Promise<NotarialTerm> {
    return this.notarialTermsService.create(data);
  }

  @Get()
  findAll(): Promise<NotarialTerm[]> {
    return this.notarialTermsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<NotarialTerm> {
    return this.notarialTermsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<NotarialTerm>): Promise<NotarialTerm> {
    return this.notarialTermsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.notarialTermsService.remove(+id);
  }
}