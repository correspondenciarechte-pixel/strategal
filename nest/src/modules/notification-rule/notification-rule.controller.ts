import { Controller, Get, Post, Body, Patch, Param, Delete, } from '@nestjs/common';
import { NotificationRulesService } from './notification-rule.service';
import { CreateNotificationRuleDto } from './dto/create-notification-rule.dto';
import { UpdateNotificationRuleDto } from './dto/update-notification-rule.dto';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Notification Rules')
@Controller('notification-rules')
export class NotificationRulesController {
  constructor(
    private readonly notificationRulesService: NotificationRulesService,
  ) {}

  @Post()
  async CreateRule(@Body() createDto: CreateNotificationRuleDto) {
    return this.notificationRulesService.CreateRule(createDto);
  }

  @Get()
  async FindAllRules() {
    return this.notificationRulesService.FindAll();
  }

  @Get(':id')
  async FindRuleById(@Param('id') id: string) {
    return this.notificationRulesService.FindOne(id);
  }

  @Patch(':id')
  async UpdateRule(
    @Param('id') id: string,
    @Body() updateDto: UpdateNotificationRuleDto,
  ) {
    return this.notificationRulesService.UpdateRule(id, updateDto);
  }

  @Delete(':id')
  async DeleteRule(@Param('id') id: string) {
    return this.notificationRulesService.DeleteRule(id);
  }
}