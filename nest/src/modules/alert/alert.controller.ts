import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AlertsService } from './alert.service';
import { Alert } from './alert.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';

@ApiTags('alerts')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Post('notifications')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create assignment notification with email delivery' })
  @ApiResponse({ status: 201, description: 'Notification created and email sent', type: NotificationResponseDto })
  CreateNotification(@Body() createNotificationDto: CreateNotificationDto): Promise<NotificationResponseDto> {
    return this.alertsService.CreateNotification(createNotificationDto);
  }

  @Post('case-assignment/:userId/:caseFileId')
  @HttpCode(HttpStatus.CREATED)
  sendCaseAssignmentNotification(
    @Param('userId') userId: string,
    @Param('caseFileId') caseFileId: string
  ): Promise<Alert> {
    return this.alertsService.SendCaseAssignmentNotification(+userId, +caseFileId);
  }

  @Get('user')
async getUserNotifications(
  @Query('userId') userId: number,
  @Query('limit') limit = 5
) {
  const notifications = await this.alertsService.GetRecentNotificationsForUser(userId, limit);

  return {
    success: true,
    message: 'Notificaciones cargadas correctamente',
    data: notifications,
  };
}


}