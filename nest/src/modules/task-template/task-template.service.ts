import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';

import { TaskTemplate } from './task-template.entity';
import { TaskTemplateDto } from './dto/task-template.dto';
import { UpdateTaskTemplateDto } from './dto/update-task-template.dto';

@Injectable()
export class TaskTemplateService {
  private readonly uploadDir = './uploadtemplates';

  constructor(
    @InjectRepository(TaskTemplate)
    private readonly taskTemplateRepository: Repository<TaskTemplate>,
  ) {
    this.EnsureUploadDirExists();
  }

  private EnsureUploadDirExists(): void {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async Create(dto: TaskTemplateDto): Promise<TaskTemplate> {
    const template = this.taskTemplateRepository.create(dto);
    return await this.taskTemplateRepository.save(template);
  }

  async GetAll(): Promise<TaskTemplate[]> {
    return await this.taskTemplateRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async GetById(id: number): Promise<TaskTemplate> {
    const template = await this.taskTemplateRepository.findOneBy({ id });
    if (!template) {
      throw new NotFoundException(`TaskTemplate con id ${id} no existe`);
    }
    return template;
  }

  async Update(id: number, dto: UpdateTaskTemplateDto): Promise<TaskTemplate> {
    const template = await this.GetById(id);
    Object.assign(template, dto);
    return await this.taskTemplateRepository.save(template);
  }

  async Delete(id: number): Promise<void> {
    const template = await this.GetById(id);

    const templateFolder = path.join(this.uploadDir, `template-${id}`);
    if (fs.existsSync(templateFolder)) {
      fs.rmSync(templateFolder, { recursive: true, force: true });
    }

    await this.taskTemplateRepository.remove(template);
  }

  async GetLastDays(days: number): Promise<TaskTemplate[]> {
    const today = new Date();
    const pastDate = new Date(today);
    pastDate.setDate(today.getDate() - days);
    pastDate.setHours(0, 0, 0, 0);

    return await this.taskTemplateRepository.find({
      where: { createdAt: MoreThanOrEqual(pastDate) },
      order: { createdAt: 'DESC' },
    });
  }

  async SaveTaskData(templateId: number, taskDataJson: string): Promise<TaskTemplate> {
    const template = await this.GetById(templateId);
    template.taskData = taskDataJson;
    return await this.taskTemplateRepository.save(template);
  }


  async UploadDocuments(
    id: number,
    files: Express.Multer.File[],
    removedIds: (string | number)[] = [],
    updatedLabels?: Array<{ fileName: string; label: string }>,
    politicaFile?: Express.Multer.File,
  ): Promise<TaskTemplate> {
    const template = await this.GetById(id);
    const templateFolder = path.join(this.uploadDir, `template-${id}`);

    if (!fs.existsSync(templateFolder)) {
      fs.mkdirSync(templateFolder, { recursive: true });
    }

    if (!template.documentLinks) {
      template.documentLinks = [];
    }

    // Manejar politicaFile si se proporciona
    if (politicaFile) {
      // Si ya existe un documento de política, podemos optar por eliminarlo o dejar que se sobrescriba
      // Por simplicidad, generamos un nuevo nombre único
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const fileExtension = politicaFile.originalname.split('.').pop();
      const fileName = `policy-${uniqueSuffix}.${fileExtension}`;
      const filePath = path.join(templateFolder, fileName);

      fs.writeFileSync(filePath, politicaFile.buffer);

      // Si había una política anterior, intentar eliminar el archivo físico
      if (template.policyDocumentLink && template.policyDocumentLink.url) {
        if (fs.existsSync(template.policyDocumentLink.url)) {
          try {
            fs.unlinkSync(template.policyDocumentLink.url);
          } catch (e) {
            console.warn(`⚠️ Error al eliminar política anterior: ${e.message}`);
          }
        }
      }

      template.policyDocumentLink = {
        url: filePath,
        fileName: politicaFile.originalname,
        label: 'Políticas y Procedimientos'
      };

      console.log(`✅ Agregada política: ${politicaFile.originalname} a plantilla ${id}`);
    }

    // Actualizar labels de documentos existentes
    if (updatedLabels && updatedLabels.length > 0) {
      // Asegurar que documentLinks esté inicializado
      if (!template.documentLinks || template.documentLinks.length === 0) {
        console.warn(`⚠️ Plantilla ${id} no tiene documentLinks, no se pueden actualizar labels`);
      } else {
        let hasLabelChanges = false;
        template.documentLinks = template.documentLinks.map(doc => {
          const labelUpdate = updatedLabels.find(ul => ul.fileName === doc.fileName);
          if (labelUpdate) {
            // Actualizar si el label es diferente
            if (labelUpdate.label !== doc.label) {
              hasLabelChanges = true;
              console.log(`🔄 Actualizando label de ${doc.fileName}: "${doc.label}" -> "${labelUpdate.label}"`);
              return {
                ...doc,
                label: labelUpdate.label
              };
            }
          }
          return doc;
        });

        if (hasLabelChanges) {
          console.log(`✅ Actualizados ${updatedLabels.length} label(s) para plantilla ${id}`);
        } else if (updatedLabels.length > 0) {
          console.log(`ℹ️ Labels recibidos pero no hubo cambios reales en plantilla ${id}`);
        }
      }
    }

    if (removedIds.length > 0 && template.documentLinks.length > 0) {
      template.documentLinks = template.documentLinks.filter(doc => {
        const shouldRemove = removedIds.includes(doc.fileName) ||
          removedIds.includes(doc.label);

        if (shouldRemove) {
          const fileBaseName = path.basename(doc.url);
          const filePath = path.join(templateFolder, fileBaseName);

          if (fs.existsSync(filePath)) {
            try {
              fs.unlinkSync(filePath);
              console.log(`✅ Eliminado: ${filePath}`);
            } catch (e) {
              console.warn(`⚠️ Error al eliminar ${filePath}: ${e.message}`);
            }
          }
        }

        return !shouldRemove;
      });
    }

    if (files && files.length > 0) {
      const newDocumentLinks = files.map(file => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const fileExtension = file.originalname.split('.').pop();
        const fileName = `doc-${uniqueSuffix}.${fileExtension}`;
        const filePath = path.join(templateFolder, fileName);

        fs.writeFileSync(filePath, file.buffer);

        const labelUpdate = updatedLabels?.find(ul => ul.fileName === file.originalname);
        const documentLabel = labelUpdate?.label || file.originalname;


        return {
          url: filePath,
          fileName: file.originalname,
          label: documentLabel,
        };
      });

      template.documentLinks = [...(template.documentLinks || []), ...newDocumentLinks];
      console.log(`✅ Agregados ${files.length} archivo(s) nuevo(s) a plantilla ${id}`);
    }

    const savedTemplate = await this.taskTemplateRepository.save(template);
    console.log(`✅ Plantilla ${id} guardada exitosamente. Documentos: ${savedTemplate.documentLinks?.length || 0}`);
    return savedTemplate;
  }

  /**
   * Obtiene un documento de plantilla por ID y nombre de archivo
   * @param templateId ID de la plantilla
   * @param fileName Nombre del archivo
   * @returns Promise<{ filePath: string; contentType: string }> Información del archivo
   */
  async GetTemplateDocument(templateId: number, fileName: string): Promise<{ filePath: string; contentType: string }> {
    const template = await this.GetById(templateId);

    const document = template.documentLinks?.find(doc =>
      doc.fileName === fileName || path.basename(doc.url) === fileName
    );

    if (!document) {
      throw new NotFoundException(`Documento ${fileName} no encontrado en la plantilla ${templateId}`);
    }

    const filePath = document.url;

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException(`Archivo ${fileName} no existe en el sistema de archivos`);
    }

    const ext = path.extname(fileName).toLowerCase();
    const contentType = this.GetContentType(ext);

    return { filePath, contentType };
  }

  /**
   * Obtiene el tipo de contenido basado en la extensión del archivo
   * @param extension Extensión del archivo
   * @returns string Tipo de contenido MIME
   */
  private GetContentType(extension: string): string {
    const contentTypes: { [key: string]: string } = {
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.txt': 'text/plain',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif'
    };

    return contentTypes[extension] || 'application/octet-stream';
  }

}