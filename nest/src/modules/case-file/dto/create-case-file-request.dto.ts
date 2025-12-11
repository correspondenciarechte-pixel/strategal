import { IsOptional, IsString, IsArray, IsNumber, ValidateNested, IsBoolean } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { CreateClientDto } from '../../client/dto/create-client.dto';

export class CreateCaseFileRequestDto {
  @IsOptional()
  @IsString()
  caseNumber?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  observations?: string;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  subjectId?: number;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  authorityId?: number;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  roomId?: number;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) => typeof value === 'string' ? JSON.parse(value) : value)
  userId?: number[];

  @IsOptional()
  @Transform(({ value }) => parseInt(value)) 
  clientId?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateClientDto) 
  newClient?: CreateClientDto;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true || value === '1')
  isDirectAppeal?: boolean | null;

  @IsOptional()
  @IsString()
  sourceCaseNumber?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  isLandlord?: boolean;
  
}
