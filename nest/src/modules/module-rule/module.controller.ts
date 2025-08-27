import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ModuleRulesService } from './module-rule.service';
import { ModuleRule } from './module-rule.entity';

@Controller('module-rules')
export class ModuleRulesController {
  constructor(private readonly moduleRulesService: ModuleRulesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<ModuleRule>): Promise<ModuleRule> {
    return this.moduleRulesService.create(data);
  }

  @Get()
  findAll(): Promise<ModuleRule[]> {
    return this.moduleRulesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<ModuleRule> {
    return this.moduleRulesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<ModuleRule>): Promise<ModuleRule> {
    return this.moduleRulesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.moduleRulesService.remove(+id);
  }
}