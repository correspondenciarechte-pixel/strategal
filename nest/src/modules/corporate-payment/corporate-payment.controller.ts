import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { CorporatePaymentsService } from './corporate-payment.service';
import { CorporatePayment } from './corporate-payment.entity';

@Controller('corporate-payments')
export class CorporatePaymentsController {
  constructor(private readonly corporatePaymentsService: CorporatePaymentsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<CorporatePayment>): Promise<CorporatePayment> {
    return this.corporatePaymentsService.create(data);
  }

  @Get()
  findAll(): Promise<CorporatePayment[]> {
    return this.corporatePaymentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<CorporatePayment> {
    return this.corporatePaymentsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<CorporatePayment>): Promise<CorporatePayment> {
    return this.corporatePaymentsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.corporatePaymentsService.remove(+id);
  }
}