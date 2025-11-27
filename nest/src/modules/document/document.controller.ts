import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { DocumentsService } from './document.service';
import { Document } from './document.entity';
import { DocumentVersionDto, DocumentVersionFileDto, DocumentTypeDto, UploadedByDto } from './dto/document-version.dto';

@ApiTags('documents')
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  private mapToDocumentVersionDto(document: Document): DocumentVersionDto {
    return {
      id: document.id,
      version: document.version,
      createdAt: document.createdAt,
      documentType: document.documentType && document.documentType.id && document.documentType.name ? {
        id: document.documentType.id,
        name: document.documentType.name
      } : null,
      uploadedBy: document.uploadedBy ? {
        id: document.uploadedBy.id,
        firstName: document.uploadedBy.firstName,
        lastName: document.uploadedBy.lastName
      } : null,
      file: document.file ? {
        id: document.file.id,
        name: document.file.name,
        url: document.file.url,
        originalFileName: document.file.originalFileName || document.file.name
      } : null as any
    };
  }

  @Get('casefile/:caseFileId/versions/:fileName')
  @ApiOperation({ summary: 'Obtener todas las versiones de un archivo' })
  @ApiParam({ name: 'caseFileId', description: 'ID del expediente', type: Number })
  @ApiParam({ name: 'fileName', description: 'Nombre del archivo', type: String })
  @ApiResponse({ 
    status: 200, 
    description: 'Versiones del archivo obtenidas exitosamente',
    type: [DocumentVersionDto]
  })
  async GetFileVersions(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Param('fileName') fileName: string
  ): Promise<DocumentVersionDto[]> {
    const documents = await this.documentsService.GetFileVersions(caseFileId, fileName);
    return documents.map(doc => this.mapToDocumentVersionDto(doc));
  }

  @Get('casefile/:caseFileId/versions/by-id/:documentId')
  @ApiOperation({ summary: 'Obtener todas las versiones de un archivo por documentId/fatherId' })
  @ApiParam({ name: 'caseFileId', description: 'ID del expediente', type: Number })
  @ApiParam({ name: 'documentId', description: 'ID del documento (cualquier versión)', type: Number })
  @ApiResponse({ status: 200, description: 'Versiones obtenidas', type: [DocumentVersionDto] })
  async getFileVersionsById(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Param('documentId', ParseIntPipe) documentId: number
  ): Promise<DocumentVersionDto[]> {
    const documents = await this.documentsService.GetFileVersionsByDocumentId(caseFileId, documentId);
    return documents.map(doc => this.mapToDocumentVersionDto(doc));
  }
}