import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ImpiTrackingCaseFileService } from './impi-tracking-case-file.service';
import { AuthGuard } from '../user-access-tokens/jwt.guard';

@ApiTags('ImpiTrackingCaseFile')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('ImpiTrackingCaseFile')
export class ImpiTrackingCaseFileController {
  constructor(private readonly impiTrackingCaseFileService: ImpiTrackingCaseFileService) {}

}

