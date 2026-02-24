import { Controller, Get, Post, Put, Delete, Param, Body, Query, HttpCode, HttpStatus, UploadedFiles, UseInterceptors, Res, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

import { TaskTemplateService } from './task-template.service';
import { TaskTemplate } from './task-template.entity';
import { TaskTemplateDto } from './dto/task-template.dto';
import { UpdateTaskTemplateDto } from './dto/update-task-template.dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';

interface TaskTemplateApiResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
  error?: string;
}

@ApiTags('task-templates')
@Controller('task-templates')
export class TaskTemplateController {
  constructor(private readonly taskTemplateService: TaskTemplateService) { }

  @Get()
  @ApiOperation({ summary: 'Obtener todas las plantillas de tareas' })
  @ApiQuery({ name: 'lastDays', required: false, description: 'Número de días para filtrar plantillas recientes' })
  @ApiResponse({ status: 200, description: 'Plantillas obtenidas correctamente' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor' })
  async GetAll(
    @Query('lastDays') lastDays?: string,
  ): Promise<TaskTemplateApiResponse<TaskTemplate[]>> {
    try {
      let data: TaskTemplate[];

      if (lastDays) {
        const daysNumber = parseInt(lastDays, 10);
        data = await this.taskTemplateService.GetLastDays(daysNumber);
      } else {
        data = await this.taskTemplateService.GetAll();
      }

      return {
        success: true,
        data,
        message: 'Plantillas obtenidas correctamente',
      };
    } catch (error) {
      return {
        success: false,
        data: [],
        message: 'Error al obtener las plantillas',
        error: (error as Error).message,
      };
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener plantilla de tarea por ID' })
  @ApiParam({ name: 'id', description: 'ID de la plantilla' })
  @ApiResponse({ status: 200, description: 'Plantilla encontrada correctamente' })
  @ApiResponse({ status: 404, description: 'Plantilla no encontrada' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor' })
  async GetById(
    @Param('id') id: number,
  ): Promise<TaskTemplateApiResponse<TaskTemplate>> {
    try {
      const data = await this.taskTemplateService.GetById(id);
      return {
        success: true,
        data,
        message: 'Plantilla encontrada correctamente',
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        message: 'Plantilla no encontrada',
        error: (error as Error).message,
      };
    }
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crear nueva plantilla de tarea' })
  @ApiBody({ type: TaskTemplateDto })
  @ApiResponse({ status: 201, description: 'Plantilla creada correctamente' })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor' })
  async Create(
    @Body() dto: TaskTemplateDto,
  ): Promise<TaskTemplateApiResponse<TaskTemplate>> {
    try {
      const data = await this.taskTemplateService.Create(dto);
      return {
        success: true,
        data,
        message: 'Plantilla creada correctamente',
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        message: 'Error al crear la plantilla',
        error: (error as Error).message,
      };
    }
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar plantilla de tarea' })
  @ApiParam({ name: 'id', description: 'ID de la plantilla' })
  @ApiBody({ type: UpdateTaskTemplateDto })
  @ApiResponse({ status: 200, description: 'Plantilla actualizada correctamente' })
  @ApiResponse({ status: 404, description: 'Plantilla no encontrada' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor' })
  async Update(
    @Param('id') id: number,
    @Body() dto: UpdateTaskTemplateDto,
  ): Promise<TaskTemplateApiResponse<TaskTemplate>> {
    try {
      const data = await this.taskTemplateService.Update(id, dto);
      return {
        success: true,
        data,
        message: 'Plantilla actualizada correctamente',
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        message: 'Error al actualizar la plantilla',
        error: (error as Error).message,
      };
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar plantilla de tarea' })
  @ApiParam({ name: 'id', description: 'ID de la plantilla' })
  @ApiResponse({ status: 200, description: 'Plantilla eliminada correctamente' })
  @ApiResponse({ status: 404, description: 'Plantilla no encontrada' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor' })
  async Delete(
    @Param('id') id: number,
  ): Promise<TaskTemplateApiResponse<null>> {
    try {
      await this.taskTemplateService.Delete(id);
      return {
        success: true,
        data: null,
        message: 'Plantilla eliminada correctamente',
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        message: 'Error al eliminar la plantilla',
        error: (error as Error).message,
      };
    }
  }

  @Put(':id/taskdata')
  @ApiOperation({ summary: 'Guardar datos de tarea en plantilla' })
  @ApiParam({ name: 'id', description: 'ID de la plantilla' })
  @ApiBody({ schema: { type: 'object', properties: { taskData: { type: 'string' } } } })
  @ApiResponse({ status: 200, description: 'Datos de tarea guardados correctamente' })
  @ApiResponse({ status: 404, description: 'Plantilla no encontrada' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor' })
  async SaveTaskData(
    @Param('id') id: number,
    @Body() body: { taskData: string },
  ): Promise<TaskTemplateApiResponse<TaskTemplate>> {
    try {
      const data = await this.taskTemplateService.SaveTaskData(id, body.taskData);
      return {
        success: true,
        data,
        message: 'Datos de tarea guardados correctamente',
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        message: 'Error al guardar datos de tarea',
        error: (error as Error).message,
      };
    }
  }

  @Post(':id/upload-documents')
  @UseInterceptors(FileFieldsInterceptor([
    { name: 'files', maxCount: 20 },
    { name: 'politicaFile', maxCount: 1 },
  ]))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Subir o eliminar documentos de apoyo de plantilla' })
  @ApiParam({ name: 'id', description: 'ID de la plantilla' })
  @ApiResponse({ status: 200, description: 'Documentos actualizados correctamente' })
  @ApiResponse({ status: 404, description: 'Plantilla no encontrada' })
  async UploadDocuments(
    @Param('id') id: number,
    @UploadedFiles() files: { files?: Express.Multer.File[], politicaFile?: Express.Multer.File[] },
    @Body('removedIds') removedIdsJson?: string,
    @Body('updatedLabels') updatedLabelsJson?: string,
  ): Promise<TaskTemplateApiResponse<TaskTemplate>> {
    try {
      const removedIds = removedIdsJson ? JSON.parse(removedIdsJson) : [];
      const updatedLabels = updatedLabelsJson ? JSON.parse(updatedLabelsJson) : undefined;

      const data = await this.taskTemplateService.UploadDocuments(
        id,
        files.files || [],
        removedIds,
        updatedLabels,
        files.politicaFile ? files.politicaFile[0] : undefined
      );

      return {
        success: true,
        data,
        message: 'Documentos actualizados correctamente',
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        message: 'Error al actualizar documentos',
        error: (error as Error).message,
      };
    }
  }

  @Get('template/:templateId/document/:fileName')
  @ApiOperation({ summary: 'Obtener documento de plantilla' })
  @ApiParam({ name: 'templateId', description: 'ID de la plantilla' })
  @ApiParam({ name: 'fileName', description: 'Nombre del archivo' })
  async GetTemplateDocument(
    @Param('templateId') templateId: number,
    @Param('fileName') fileName: string,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const { filePath, contentType } = await this.taskTemplateService.GetTemplateDocument(templateId, fileName);

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);

      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(res);

    } catch (error) {
      if (error instanceof NotFoundException) {
        res.status(404).json({ success: false, message: error.message });
      } else {
        res.status(500).json({ success: false, message: 'Error interno del servidor' });
      }
    }
  }
}

