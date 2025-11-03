import { Controller, Get, Post, Body, Param, HttpCode, HttpStatus, Query, UseGuards, Req, Patch, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AlertsService } from './alert.service';
import { Alert } from './alert.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { JwtAuthGuard } from '../user-access-tokens/jwt.guard';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';

@ApiTags('alerts')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Patch(':id/handle')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Mark an alert as handled' })
  @ApiResponse({ status: 204, description: 'Alert successfully marked as handled.' })
  @ApiResponse({ status: 404, description: 'Alert not found.' })
  MarkAsHandled(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.MarkAsHandled(id);
  }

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
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get recent notifications for authenticated user' })
  @ApiResponse({ status: 200, description: 'Notifications retrieved successfully' })
  async GetUserNotifications(
    @Req() request: CustomRequest,
    @Query('limit') limit = 5
  ) {
    const userId = request.user?.id;
    if (!userId) {
      throw new Error('User not authenticated.');
    }

    const notifications = await this.alertsService.GetRecentNotificationsForUser(userId, limit);

    return {
      success: true,
      message: 'Notificaciones cargadas correctamente',
      data: notifications,
    };
  }

  @Get('unread-count')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get unread alerts count for authenticated user' })
  @ApiResponse({ status: 200, description: 'Unread count retrieved' })
  async GetUnreadCount(@Req() request: CustomRequest) {
    const userId = request.user?.id;
    if (!userId) {
      throw new Error('User not authenticated.');
    }

    const unreadCount = await this.alertsService.GetUnreadCount(userId);
    return {
      success: true,
      unreadCount
    };
  }
}