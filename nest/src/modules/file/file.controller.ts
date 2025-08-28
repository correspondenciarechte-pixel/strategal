import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Req  } from '@nestjs/common';
import { FilesService } from './file.service';
import { File } from './file.entity';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CreateExpedienteDto } from './dto/create-expediente.dto';

@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<File>): Promise<File> {
    return this.filesService.create(data);
  }

  @Get()
  findAll(): Promise<File[]> {
    return this.filesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<File> {
    return this.filesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<File>): Promise<File> {
    return this.filesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.filesService.remove(+id);
  }

@Post('expedientes')
  @ApiBearerAuth() 
  @ApiOperation({ summary: 'Crear nuevo expediente' })
  @ApiResponse({ 
    status: 201, 
    description: 'Expediente creado exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Expediente creado exitosamente' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'number', example: 1 },
            numeroExpediente: { type: 'string', example: 'EXP-2025-001' },
            titulo: { type: 'string', example: 'Divorcio contencioso' },
            descripcion: { type: 'string', example: 'Caso de divorcio por causales de adulterio' },
            cliente: { type: 'string', example: 'Juan Pérez' },
            materia: { type: 'string', example: 'Derecho Familiar' },
            fechaVencimiento: { type: 'string', example: '2025-12-31' },
            prioridad: { type: 'string', example: 'alta' },
            estado: { type: 'string', example: 'activo' },
            creadoPor: { type: 'string', example: 'Admin Usuario' },
            fechaCreacion: { type: 'string', example: '2025-08-27T...' }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 403, description: 'No tienes autorización para crear expedientes' })
  @ApiResponse({ status: 401, description: 'No autorizado - Token requerido' })
  async createExpediente(
    @Body() expedienteData: CreateExpedienteDto,
    @Req() req: any
  ) {
    return this.filesService.createExpediente(expedienteData, req.user);
  }
}

