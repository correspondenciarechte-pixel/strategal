import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { SixMonthFollowUpsService } from './six-month-follow-up.service';
import { SixMonthFollowUp } from './six-month-follow-up.entity';

@Controller('six-month-follow-ups')
export class SixMonthFollowUpsController {
  constructor(private readonly sixMonthFollowUpsService: SixMonthFollowUpsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<SixMonthFollowUp>): Promise<SixMonthFollowUp> {
    return this.sixMonthFollowUpsService.create(data);
  }

  @Get()
  findAll(): Promise<SixMonthFollowUp[]> {
    return this.sixMonthFollowUpsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<SixMonthFollowUp> {
    return this.sixMonthFollowUpsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<SixMonthFollowUp>): Promise<SixMonthFollowUp> {
    return this.sixMonthFollowUpsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.sixMonthFollowUpsService.remove(+id);
  }
}