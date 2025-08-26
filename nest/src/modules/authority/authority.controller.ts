import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthoritiesService } from './authority.service';
import { Authority } from './authority.entity';

@Controller('authorities')
export class AuthoritiesController {
  constructor(private readonly authoritiesService: AuthoritiesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Authority>): Promise<Authority> {
    return this.authoritiesService.create(data);
  }

  @Get()
  findAll(): Promise<Authority[]> {
    return this.authoritiesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Authority> {
    return this.authoritiesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Authority>): Promise<Authority> {
    return this.authoritiesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.authoritiesService.remove(+id);
  }
}