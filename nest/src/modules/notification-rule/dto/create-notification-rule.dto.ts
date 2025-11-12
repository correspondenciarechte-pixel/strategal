import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateNotificationRuleDto {
  @ApiProperty()
  @IsString()
  subjectId: string;

  @ApiProperty()
  @IsString()
  AuthId: string; 

  @ApiProperty()
  @IsBoolean()
  isSendToUsers: boolean;

  @ApiProperty()
  @IsBoolean()
  isSendToClients: boolean;

  @ApiProperty({ example: 1 })
  @IsInt()
  @IsIn([1, 2]) 
  triggerType: number;

  @ApiProperty({ required: false, example: '0 9 * * 1-5' })
  @IsOptional()
  @IsString()
  frequency?: string;

  @ApiProperty({ required: false, example: 'expediente.admision' })
  @IsOptional()
  @IsString()
  eventKey?: string;

  @ApiProperty({ example: 'mail' })
  @IsString()
  @IsIn(['mail', 'platform', 'both'])
  channel: string;

  @ApiProperty()
  @IsString()
  template: string;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}