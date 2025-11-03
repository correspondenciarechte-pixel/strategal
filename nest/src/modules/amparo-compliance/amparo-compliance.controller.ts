import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { AmparoCompliancesService } from './amparo-compliance.service';
import { AmparoCompliance } from './amparo-compliance.entity';

@Controller('amparo-compliances')
export class AmparoCompliancesController {
  constructor(private readonly amparoCompliancesService: AmparoCompliancesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<AmparoCompliance>): Promise<AmparoCompliance> {
    return this.amparoCompliancesService.create(data);
  }

  @Get()
  findAll(): Promise<AmparoCompliance[]> {
    return this.amparoCompliancesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<AmparoCompliance> {
    return this.amparoCompliancesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<AmparoCompliance>): Promise<AmparoCompliance> {
    return this.amparoCompliancesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.amparoCompliancesService.remove(+id);
  }
}