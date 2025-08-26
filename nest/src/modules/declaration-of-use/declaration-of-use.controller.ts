import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { DeclarationOfUsesService } from './declaration-of-use.service';
import { DeclarationOfUse } from './declaration-of-use.entity';

@Controller('declaration-of-uses')
export class DeclarationOfUsesController {
  constructor(private readonly declarationOfUsesService: DeclarationOfUsesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<DeclarationOfUse>): Promise<DeclarationOfUse> {
    return this.declarationOfUsesService.create(data);
  }

  @Get()
  findAll(): Promise<DeclarationOfUse[]> {
    return this.declarationOfUsesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<DeclarationOfUse> {
    return this.declarationOfUsesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<DeclarationOfUse>): Promise<DeclarationOfUse> {
    return this.declarationOfUsesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.declarationOfUsesService.remove(+id);
  }
}