import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { TreasuryService } from './treasury.service';
import { Treasury } from './treasury.entity';

@Controller('treasury')
export class TreasuryController {
  constructor(private readonly treasuryService: TreasuryService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Treasury>): Promise<Treasury> {
    return this.treasuryService.create(data);
  }

  @Get()
  findAll(): Promise<Treasury[]> {
    return this.treasuryService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Treasury> {
    return this.treasuryService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Treasury>): Promise<Treasury> {
    return this.treasuryService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.treasuryService.remove(+id);
  }
}