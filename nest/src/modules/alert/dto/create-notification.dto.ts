import { IsNotEmpty, IsOptional, IsInt, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateNotificationDto {
  @ApiProperty({ description: 'ID del usuario' })
  @IsNotEmpty()
  @IsInt()
  userId: number;

  @ApiPropertyOptional({ description: 'ID del expediente' })
  @IsOptional()
  @IsInt()
  caseFileId?: number;

  @ApiPropertyOptional({ description: 'ID de la tarea' })
  @IsOptional()
  @IsInt()
  taskId?: number;

  @ApiPropertyOptional({ description: 'Razón o mensaje de la notificación' })
  @IsOptional()
  @IsString()
  reason?: string;
}
