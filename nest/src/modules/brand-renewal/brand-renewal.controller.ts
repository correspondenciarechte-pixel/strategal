import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { BrandRenewalsService } from './brand-renewal.service';
import { BrandRenewal } from './brand-renewal.entity';

@Controller('brand-renewals')
export class BrandRenewalsController {
  constructor(private readonly brandRenewalsService: BrandRenewalsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<BrandRenewal>): Promise<BrandRenewal> {
    return this.brandRenewalsService.create(data);
  }

  @Get()
  findAll(): Promise<BrandRenewal[]> {
    return this.brandRenewalsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<BrandRenewal> {
    return this.brandRenewalsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<BrandRenewal>): Promise<BrandRenewal> {
    return this.brandRenewalsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.brandRenewalsService.remove(+id);
  }
}