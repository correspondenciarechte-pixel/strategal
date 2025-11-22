import { Controller, Get, Post, Body, Param, Query, UseInterceptors, UploadedFiles, ParseIntPipe, UseGuards, Req, BadRequestException, } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { TrackingCaseFilesService } from './tracking-case-file.service';
import { AuthGuard } from '../user-access-tokens/jwt.guard';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiConsumes, ApiBody } from '@nestjs/swagger';

@Controller('TrackingCaseFile')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class TrackingCaseFilesController {
  constructor(private readonly trackingService: TrackingCaseFilesService) {}

  @Get('headers')
  @ApiOperation({ 
    summary: 'Obtener headers de tracking',
    description: 'Obtiene los headers (columnas) disponibles según la materia. Los headers son independientes de la autoridad seleccionada.'
  })
  @ApiQuery({ name: 'authorityId', type: 'number', example: 13, required: false })
  @ApiQuery({ name: 'subjectId', type: 'number', example: 8, required: true })
  @ApiResponse({ status: 200, description: 'Headers obtenidos exitosamente' })
  async GetTrackingHeaders(
    @Query('authorityId') authorityId?: string,
    @Query('subjectId') subjectId?: string,
    @Req() req?: CustomRequest,
  ) {
    try {
      console.log('GET /headers - Parámetros recibidos:', { authorityId, subjectId });
      
      this.trackingService.ValidateUser(req.user);

      const subjectIdNum = subjectId ? parseInt(subjectId, 10) : null;

      console.log('Parámetros parseados:', { subjectIdNum });

      if (!subjectIdNum || isNaN(subjectIdNum)) {
        throw new BadRequestException('subjectId es requerido y debe ser un número válido');
      }

      const headers = await this.trackingService.FindHeadersBySubject(subjectIdNum);

      console.log('Headers encontrados:', headers);

      return {
        success: true,
        statusCode: 200,
        message: 'Headers obtenidos exitosamente',
        data: headers,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error en GetTrackingHeaders:', error);
      this.trackingService.HandleControllerError(error);
    }
  }

  @Get('case/:caseFileId')
  @ApiOperation({ 
    summary: 'Obtener tracking de un expediente',
    description: 'Obtiene todos los registros de tracking de un expediente específico'
  })
  @ApiParam({ name: 'caseFileId', type: 'number', example: 1 })
  @ApiResponse({ status: 200, description: 'Tracking obtenido exitosamente' })
  async GetTrackingByCaseFile(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Req() req: CustomRequest,
  ) {
    try {
      this.trackingService.ValidateUser(req.user);

      const trackings = await this.trackingService.FindAllByCaseFile(caseFileId);

      return {
        success: true,
        statusCode: 200,
        message: 'Tracking obtenido exitosamente',
        data: trackings,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.trackingService.HandleControllerError(error);
    }
  }

  @Post('bulk-save')
  @UseInterceptors(FilesInterceptor('files', 50))
  @ApiOperation({ 
    summary: 'Guardar múltiples tracking records con archivos',
    description: 'Guarda o actualiza múltiples registros de tracking con sus respectivos archivos'
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Records en formato JSON y archivos opcionales',
    schema: {
      type: 'object',
      properties: {
        records: {
          type: 'string',
          description: 'JSON string con array de records',
          example: '[{"caseFileId":1,"trackingHeaderId":6,"trackingDate":"2024-10-23","comments":"Admisión aprobada","fileIndex":0}]'
        },
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description: 'Archivos opcionales'
        }
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Registros guardados exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        statusCode: { type: 'number', example: 200 },
        message: { type: 'string', example: '3 registro(s) guardado(s) exitosamente' },
        data: { type: 'array', items: { type: 'object' } },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async BulkSaveTrackingRecords(
    @Body('records') recordsJson: string,
    @UploadedFiles() files: Express.Multer.File[],
    @Req() req: CustomRequest,
  ) {
    try {
      this.trackingService.ValidateUser(req.user);

      if (!recordsJson || recordsJson.trim().length === 0) {
        throw new BadRequestException('El parámetro records es requerido');
      }

      const records = JSON.parse(recordsJson);

      if (!Array.isArray(records) || records.length === 0) {
        throw new BadRequestException('Records debe ser un array con al menos un elemento');
      }

      const savedRecords = await this.trackingService.BulkSaveWithFiles(
        records,
        files || [],
        req.user.id,
      );

      return {
        success: true,
        statusCode: 200,
        message: `${savedRecords.length} registro(s) guardado(s) exitosamente`,
        data: savedRecords,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.trackingService.HandleControllerError(error);
    }
  }

  @Get('case/:caseFileId/history')
  @ApiOperation({ 
    summary: 'Obtener historial de un expediente',
    description: 'Obtiene el historial completo de tracking de un expediente organizado por headers'
  })
  @ApiParam({ name: 'caseFileId', type: 'number', example: 1 })
  @ApiResponse({ 
    status: 200, 
    description: 'Historial obtenido exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        statusCode: { type: 'number', example: 200 },
        message: { type: 'string', example: 'Historial obtenido exitosamente' },
        data: {
          type: 'object',
          properties: {
            caseFileId: { type: 'number', example: 1 },
            totalRecords: { type: 'number', example: 5 },
            byHeader: { type: 'object' },
            timeline: { type: 'array', items: { type: 'object' } }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async GetCaseFileHistory(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Req() req: CustomRequest,
  ) {
    try {
      this.trackingService.ValidateUser(req.user);

      const history = await this.trackingService.GetCaseFileHistory(caseFileId);

      return {
        success: true,
        statusCode: 200,
        message: 'Historial obtenido exitosamente',
        data: history,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.trackingService.HandleControllerError(error);
    }
  }
}