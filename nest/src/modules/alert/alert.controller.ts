import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AlertsService } from './alert.service';
import { Alert } from './alert.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';

@ApiTags('alerts')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Alert>): Promise<Alert> {
    return this.alertsService.create(data);
  }

  @Post('notifications')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crear notificación de asignación con envío de email' })
  @ApiResponse({ status: 201, description: 'Notificación creada y email enviado', type: NotificationResponseDto })
  createNotification(@Body() createNotificationDto: CreateNotificationDto): Promise<NotificationResponseDto> {
    return this.alertsService.createNotification(createNotificationDto);
  }

  @Post('case-assignment/:userId/:caseFileId')
  @HttpCode(HttpStatus.CREATED)
  sendCaseAssignmentNotification(
    @Param('userId') userId: string,
    @Param('caseFileId') caseFileId: string
  ): Promise<Alert> {
    return this.alertsService.SendCaseAssignmentNotification(+userId, +caseFileId);
  }

  @Post('task-assignment/:userId/:taskId')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Enviar notificación de asignación de tarea con envío de email' })
  @ApiResponse({ status: 201, description: 'Notificación enviada', type: Alert })
  sendTaskAssignmentNotification(
    @Param('userId') userId: string,
    @Param('taskId') taskId: string
  ): Promise<Alert> {
    return this.alertsService.sendTaskAssignmentNotification(+userId, +taskId);
  }

  @Get()
  findAll(): Promise<Alert[]> {
    return this.alertsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Alert> {
    return this.alertsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Alert>): Promise<Alert> {
    return this.alertsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.alertsService.remove(+id);
  }
}