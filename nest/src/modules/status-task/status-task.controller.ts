import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { StatusTaskService } from './status-task.service';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthGuard } from '../user-access-tokens/jwt.guard';

@ApiTags('Status Task')
@Controller('status-task')
@UseGuards(AuthGuard)
export class StatusTaskController {
  constructor(private readonly statusTaskService: StatusTaskService) {}


}
