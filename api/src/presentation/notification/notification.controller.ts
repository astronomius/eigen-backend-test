import { RateLimit } from '../../infra/security/rate-limit.decorator';
import { Controller, Get, Param, Patch, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { GetNotificationsUseCase } from '../../application/notification/use-cases/get-notifications.use-case';
import { GetUnreadNotificationCountUseCase } from '../../application/notification/use-cases/get-unread-notification-count.use-case';
import { MarkNotificationReadUseCase } from '../../application/notification/use-cases/mark-notification-read.use-case';
import { MarkAllNotificationsReadUseCase } from '../../application/notification/use-cases/mark-all-notifications-read.use-case';
import { JwtAuthGuard } from '../../infra/http/guards/jwt-auth.guard';
import { NotificationDto } from '../../application/notification/dtos/notification.dto';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
@RateLimit({ tier: 'READ' })
export class NotificationController {
  constructor(
    private readonly getNotificationsUseCase: GetNotificationsUseCase,
    private readonly getUnreadCountUseCase: GetUnreadNotificationCountUseCase,
    private readonly markReadUseCase: MarkNotificationReadUseCase,
    private readonly markAllReadUseCase: MarkAllNotificationsReadUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get paginated notifications' })
  @ApiResponse({ status: 200, description: 'List of notifications', type: [NotificationDto] })
  async getNotifications(
    @Req() req: any,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    const userId = req.user.id;
    return this.getNotificationsUseCase.execute(userId, Number(page), Number(limit));
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  @ApiResponse({ status: 200, description: 'Unread count' })
  async getUnreadCount(@Req() req: any) {
    const userId = req.user.id;
    const count = await this.getUnreadCountUseCase.execute(userId);
    return { count };
  }

  @Patch(':id/read')
  @RateLimit({ tier: 'WRITE' })
  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiResponse({ status: 200, description: 'Notification marked as read' })
  async markAsRead(@Req() req: any, @Param('id') notificationId: string) {
    try {
      const userId = req.user.id;
      await this.markReadUseCase.execute(userId, notificationId);
      return { success: true };
    } catch (error: any) {
      if (error.message === 'Notification not found') {
        throw new ForbiddenException('Notification not found or access denied');
      }
      throw error;
    }
  }

  @Patch('read-all')
  @RateLimit({ tier: 'WRITE' })
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({ status: 200, description: 'All notifications marked as read' })
  async markAllAsRead(@Req() req: any) {
    const userId = req.user.id;
    const count = await this.markAllReadUseCase.execute(userId);
    return { success: true, count };
  }
}
