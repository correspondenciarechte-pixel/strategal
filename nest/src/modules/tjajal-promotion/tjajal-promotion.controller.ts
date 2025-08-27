import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { TjajalPromotionsService } from './tjajal-promotion.service';
import { TjajalPromotion } from './tjajal-promotion.entity';

@Controller('tjajal-promotions')
export class TjajalPromotionsController {
  constructor(private readonly tjajalPromotionsService: TjajalPromotionsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<TjajalPromotion>): Promise<TjajalPromotion> {
    return this.tjajalPromotionsService.create(data);
  }

  @Get()
  findAll(): Promise<TjajalPromotion[]> {
    return this.tjajalPromotionsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<TjajalPromotion> {
    return this.tjajalPromotionsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<TjajalPromotion>): Promise<TjajalPromotion> {
    return this.tjajalPromotionsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.tjajalPromotionsService.remove(+id);
  }
}