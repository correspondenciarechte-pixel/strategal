// --- src/clients/clients.controller.ts ---

import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ClientsService } from './client.service';
import { AuthGuard } from '../user-access-tokens/jwt.guard';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@Controller('clients')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get('search')
  @ApiOperation({ summary: 'Buscar clientes por nombre para autocomplete' })
  SearchByName(@Query('name') name: string) {
    return this.clientsService.FindByName(name);
  }
}