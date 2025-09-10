import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { RoleService } from './role.service';
import { Role } from './role.entity';

@Controller('roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Role>): Promise<Role> {
    return this.roleService.create(data);
  }

  @Get()
  findAll(): Promise<Role[]> {
    return this.roleService.findAll();
  }

  @Get(':id')
  FindRole(@Param('id') id: string): Promise<Role> {
    return this.roleService.FindRole(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Role>): Promise<Role> {
    return this.roleService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.roleService.remove(+id);
  }
}