import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { CorporateFollowUpsService } from './corporate-follow-up.service';
import { CorporateFollowUp } from './corporate-follow-up.entity';

@Controller('corporate-follow-ups')
export class CorporateFollowUpsController {
  constructor(private readonly corporateFollowUpsService: CorporateFollowUpsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<CorporateFollowUp>): Promise<CorporateFollowUp> {
    return this.corporateFollowUpsService.create(data);
  }

  @Get()
  findAll(): Promise<CorporateFollowUp[]> {
    return this.corporateFollowUpsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<CorporateFollowUp> {
    return this.corporateFollowUpsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<CorporateFollowUp>): Promise<CorporateFollowUp> {
    return this.corporateFollowUpsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.corporateFollowUpsService.remove(+id);
  }
}