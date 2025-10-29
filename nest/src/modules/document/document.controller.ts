import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { DocumentsService } from './document.service';
import { Document } from './document.entity';
import { DocumentVersionDto } from './dto/document-version.dto';

@ApiTags('documents')
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get('casefile/:caseFileId/versions/:fileName')
  @ApiOperation({ summary: 'Obtener todas las versiones de un archivo' })
  @ApiParam({ name: 'caseFileId', description: 'ID del expediente', type: Number })
  @ApiParam({ name: 'fileName', description: 'Nombre del archivo', type: String })
  @ApiResponse({ 
    status: 200, 
    description: 'Versiones del archivo obtenidas exitosamente',
    type: [DocumentVersionDto]
  })
  async getFileVersions(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Param('fileName') fileName: string
  ): Promise<DocumentVersionDto[]> {
    return this.documentsService.GetFileVersions(caseFileId, fileName);
  }
}