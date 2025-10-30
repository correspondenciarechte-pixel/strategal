import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DocumentVersionFileDto {
  @ApiProperty({ description: 'ID del archivo' })
  id: number;

  @ApiProperty({ description: 'Nombre del archivo' })
  name: string;

  @ApiProperty({ description: 'URL del archivo' })
  url: string;

  @ApiProperty({ description: 'Nombre original del archivo' })
  originalFileName: string;
}

export class DocumentTypeDto {
  @ApiProperty({ description: 'ID del tipo de documento' })
  id: number;

  @ApiProperty({ description: 'Nombre del tipo de documento' })
  name: string;
}

export class UploadedByDto {
  @ApiProperty({ description: 'ID del usuario' })
  id: number;

  @ApiProperty({ description: 'Nombre del usuario' })
  firstName: string;

  @ApiProperty({ description: 'Apellido del usuario' })
  lastName: string;
}

export class DocumentVersionDto {
  @ApiProperty({ description: 'ID del documento' })
  id: number;

  @ApiProperty({ description: 'Versión del documento' })
  version: number;

  @ApiProperty({ description: 'Fecha de creación' })
  createdAt: Date;

  @ApiPropertyOptional({ description: 'Tipo de documento', type: DocumentTypeDto })
  documentType?: DocumentTypeDto | null;

  @ApiPropertyOptional({ description: 'Usuario que subió el documento', type: UploadedByDto })
  uploadedBy?: UploadedByDto | null;

  @ApiProperty({ description: 'Información del archivo', type: DocumentVersionFileDto })
  file: DocumentVersionFileDto;
}

