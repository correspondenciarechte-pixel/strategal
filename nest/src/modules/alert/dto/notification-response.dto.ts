import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class NotificationResponseDto {
  @ApiProperty({ description: 'ID de la notificación' })
  id: number;

  @ApiProperty({ description: 'ID del usuario' })
  userId: number;

  @ApiPropertyOptional({ description: 'ID del expediente' })
  caseFileId?: number;

  @ApiPropertyOptional({ description: 'ID de la tarea' })
  taskId?: number;

  @ApiProperty({ description: 'Fecha de creación' })
  createdAt: Date;
}
