import { Injectable, NotFoundException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { File } from './file.entity';
import { User } from '../users/users.entity'; 
@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(File)
    private filesRepository: Repository<File>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(data: Partial<File>): Promise<File> {
    const newFile = this.filesRepository.create(data);
    return this.filesRepository.save(newFile);
  }

  async findAll(): Promise<File[]> {
    return this.filesRepository.find({ relations: ['document'] });
  }

  async findOne(id: number): Promise<File> {
    const file = await this.filesRepository.findOne({ where: { id }, relations: ['document'] });
    if (!file) {
      throw new NotFoundException(`File with ID ${id} not found`);
    }
    return file;
  }

  async update(id: number, data: Partial<File>): Promise<File> {
    const file = await this.findOne(id);
    this.filesRepository.merge(file, data);
    return this.filesRepository.save(file);
  }

  async remove(id: number): Promise<void> {
    const result = await this.filesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`File with ID ${id} not found`);
    }
  }

  
  async createExpediente(
    expedienteData: {
      titulo: string;
      descripcion: string;
      cliente: string;
      materia?: string;
      fechaVencimiento?: string;
      prioridad?: 'baja' | 'media' | 'alta' | 'urgente';
    },
    userPayload: any 
  ): Promise<any> {
    
    const user = await this.usersRepository.findOne({
      where: { id: userPayload.sub || userPayload.id || userPayload.userId }, 
      relations: ['role', 'rolesMapping']
    });

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    
    const rolesAutorizados = ['SuperAdmin', 'Admin'];
    const userRoleName = user.role?.name || user.rolesMapping?.principalType;
    
    if (!rolesAutorizados.includes(userRoleName)) {
      throw new ForbiddenException('No tienes autorización para crear expedientes. Solo SuperAdmin y Admin pueden hacerlo.');
    }

    if (!expedienteData.titulo || !expedienteData.descripcion || !expedienteData.cliente) {
      throw new Error('Título, descripción y cliente son campos obligatorios');
    }

    const año = new Date().getFullYear();
    const aleatorio = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const numeroExpediente = `EXP-${año}-${aleatorio}`;

    const expedienteFile = {
      name: `${numeroExpediente} - ${expedienteData.titulo}`,
      mime: 'application/expediente',
      url: `/expedientes/${numeroExpediente}`,
      weightBytes: null,
      tags: `expediente,${numeroExpediente},${expedienteData.prioridad || 'media'}`,
      titulo: expedienteData.titulo,
      descripcion: expedienteData.descripcion,
      cliente: expedienteData.cliente,
      materia: expedienteData.materia || null,
      fechaVencimiento: expedienteData.fechaVencimiento || null,
      prioridad: expedienteData.prioridad || 'media',
    };

    const nuevoExpediente = await this.create(expedienteFile);

    return {
      success: true,
      message: 'Expediente creado exitosamente',
      data: {
        id: nuevoExpediente.id,
        numeroExpediente: numeroExpediente,
        titulo: nuevoExpediente.titulo,
        descripcion: nuevoExpediente.descripcion,
        cliente: nuevoExpediente.cliente,
        materia: nuevoExpediente.materia,
        fechaVencimiento: nuevoExpediente.fechaVencimiento,
        prioridad: nuevoExpediente.prioridad,
        estado: 'activo',
        creadoPor: `${user.firstName} ${user.lastName}`,
        fechaCreacion: nuevoExpediente.createdAt,
      }
    };
  }
}