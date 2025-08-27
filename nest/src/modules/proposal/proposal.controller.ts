import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ProposalsService } from './proposal.service';
import { Proposal } from './proposal.entity';

@Controller('proposals')
export class ProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Proposal>): Promise<Proposal> {
    return this.proposalsService.create(data);
  }

  @Get()
  findAll(): Promise<Proposal[]> {
    return this.proposalsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Proposal> {
    return this.proposalsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Proposal>): Promise<Proposal> {
    return this.proposalsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.proposalsService.remove(+id);
  }
}