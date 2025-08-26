import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthorityCompliancesService } from './authority-compliance.service';
import { AuthorityCompliance } from './authority-compliance.entity';

@Controller('authority-compliances')
export class AuthorityCompliancesController {
  constructor(private readonly authorityCompliancesService: AuthorityCompliancesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<AuthorityCompliance>): Promise<AuthorityCompliance> {
    return this.authorityCompliancesService.create(data);
  }

  @Get()
  findAll(): Promise<AuthorityCompliance[]> {
    return this.authorityCompliancesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<AuthorityCompliance> {
    return this.authorityCompliancesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<AuthorityCompliance>): Promise<AuthorityCompliance> {
    return this.authorityCompliancesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.authorityCompliancesService.remove(+id);
  }
}