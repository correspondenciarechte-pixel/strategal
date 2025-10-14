import { Controller, Get, Post, Delete, Body, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { NonWorkingDaysService } from './non-working-day.service';
import { CreateNonWorkingDayDto } from './dto/create-non-working-day.dto';
import { AuthGuard } from '../user-access-tokens/jwt.guard';

@Controller('non-working-days')
@UseGuards(AuthGuard)
export class NonWorkingDaysController {
  constructor(private readonly nonWorkingDaysService: NonWorkingDaysService) {}

  @Get('authority/:authorityId')
  GetByAuthorityId(@Param('authorityId', ParseIntPipe) authorityId: number) {
    return this.nonWorkingDaysService.GetByAuthorityId(authorityId);
  }

  @Post()
  Create(@Body() createDto: CreateNonWorkingDayDto) {
    return this.nonWorkingDaysService.Create(createDto);
  }

  @Delete(':id')
  Delete(@Param('id', ParseIntPipe) id: number) {
    return this.nonWorkingDaysService.Delete(id);
  }
}