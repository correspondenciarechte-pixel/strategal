import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { LegalTermsService } from './legal-term.service';
import { LegalTerm } from './legal-term.entity';

@Controller('legal-terms')
export class LegalTermsController {
  constructor(private readonly legalTermsService: LegalTermsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<LegalTerm>): Promise<LegalTerm> {
    return this.legalTermsService.create(data);
  }

  @Get()
  findAll(): Promise<LegalTerm[]> {
    return this.legalTermsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<LegalTerm> {
    return this.legalTermsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<LegalTerm>): Promise<LegalTerm> {
    return this.legalTermsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.legalTermsService.remove(+id);
  }
}