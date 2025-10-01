import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { TaskTemplateService } from './task-template.service';
import { TaskTemplate } from './task-template.entity';
import { TaskTemplateDto } from './dto/task-template.dto';
import { UpdateTaskTemplateDto } from './dto/update-task-template.dto';

interface TaskTemplateApiResponse<T> {
  success: boolean;
  data: T | null;   
  message: string;
  error?: string;
}

@Controller('task-templates')
export class TaskTemplateController {
  constructor(private readonly taskTemplateService: TaskTemplateService) {}

  @Get()
  async findAll(
    @Query('lastDays') lastDays?: string,
  ): Promise<TaskTemplateApiResponse<TaskTemplate[]>> {
    try {
      let data: TaskTemplate[];

      if (lastDays) {
        const daysNumber = parseInt(lastDays, 10);
        data = await this.taskTemplateService.findLastDays(daysNumber);
      } else {
        data = await this.taskTemplateService.findAll();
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
  async findOne(
    @Param('id') id: number,
  ): Promise<TaskTemplateApiResponse<TaskTemplate>> {
    try {
      const data = await this.taskTemplateService.findOne(id);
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
  async create(
    @Body() dto: TaskTemplateDto,
  ): Promise<TaskTemplateApiResponse<TaskTemplate>> {
    try {
      const data = await this.taskTemplateService.create(dto);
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
  async update(
    @Param('id') id: number,
    @Body() dto: UpdateTaskTemplateDto,
  ): Promise<TaskTemplateApiResponse<TaskTemplate>> {
    try {
      const data = await this.taskTemplateService.update(id, dto);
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
  async remove(
    @Param('id') id: number,
  ): Promise<TaskTemplateApiResponse<null>> {
    try {
      await this.taskTemplateService.remove(id);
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
  async saveTaskData(
    @Param('id') id: number,
    @Body() body: { taskData: string },
  ): Promise<TaskTemplateApiResponse<TaskTemplate>> {
    try {
      const data = await this.taskTemplateService.saveTaskData(id, body.taskData);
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
}
