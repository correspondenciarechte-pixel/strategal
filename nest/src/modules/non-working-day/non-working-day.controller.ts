import { Controller, Get, Post, Delete, Body, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { NonWorkingDaysService } from './non-working-day.service';
import { CreateNonWorkingDayDto } from './dto/create-non-working-day.dto';
import { AuthGuard } from '../user-access-tokens/jwt.guard';

@Controller('non-working-days/authority')
@UseGuards(AuthGuard)
export class NonWorkingDaysController {
  constructor(private readonly nonWorkingDaysService: NonWorkingDaysService) {}

  @Get(':authorityId')
  GetByAuthorityId(@Param('authorityId', ParseIntPipe) authorityId: number) {
    return this.nonWorkingDaysService.GetByAuthorityId(authorityId);
  }

  @Post()
  Create(@Body() createNonWorkingDayDto: CreateNonWorkingDayDto) {
    return this.nonWorkingDaysService.Create(createNonWorkingDayDto);
  }

  @Delete(':id')
  Delete(@Param('id') id: number) {
    return this.nonWorkingDaysService.Delete(+id);
  }
}