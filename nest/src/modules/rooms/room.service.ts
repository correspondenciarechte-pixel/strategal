import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from './room.entity';
import { Subject } from '../subject/subject.entity';

@Injectable()
export class RoomService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
  ) { }

  async Create(
    roomName: string,
    roomNumber: number,
    subjectParam: any,
  ): Promise<Room> {
    const subjectId =
      typeof subjectParam === 'object' ? subjectParam.id : Number(subjectParam);

    if (!subjectId || isNaN(subjectId)) {
      throw new BadRequestException('Materia (subjectId) es requerida y debe ser un número válido.');
    }

    const existingRoom = await this.roomRepository
      .createQueryBuilder('room')
      .where('room.roomNumber = :roomNumber', { roomNumber })
      .andWhere('room.subjectId = :subjectId', { subjectId })
      .andWhere('room.deletedAt IS NULL')
      .getOne();

    if (existingRoom) {
      throw new BadRequestException(
        'Ya existe una sala con ese número para esta materia.',
      );
    }

    const room = this.roomRepository.create({
      roomName,
      roomNumber,
      subjectId,
      subject: { id: subjectId } as Subject,
    });
    
    const savedRoom = await this.roomRepository.save(room);
    return savedRoom;
  }

  async Update(id: number, data: Partial<Room>): Promise<Room> {
    const room = await this.roomRepository.findOne({ where: { id } });

    if (!room) {
      throw new NotFoundException(`Room con ID ${id} no encontrada`);
    }

    const subjectId = (data as any)?.subjectId;

    if (subjectId && room.roomNumber) {
      const existingRoom = await this.roomRepository
        .createQueryBuilder('room')
        .where('room.roomNumber = :roomNumber', { roomNumber: data.roomNumber ?? room.roomNumber })
        .andWhere('room.subjectId = :subjectId', { subjectId })
        .andWhere('room.id != :id', { id })
        .andWhere('room.deletedAt IS NULL')
        .getOne();

      if (existingRoom) {
        throw new BadRequestException(
          'Ya existe una sala con ese número para esta materia.',
        );
      }
    }

    if (data.roomName) room.roomName = data.roomName;
    if (data.roomNumber) room.roomNumber = data.roomNumber;
    if (subjectId) {
      room.subject = { id: subjectId } as any;
      room.subjectId = subjectId;
    }

    return await this.roomRepository.save(room);
  }

  async SoftDelete(id: number): Promise<void> {
    const result = await this.roomRepository.softDelete(id);

    if (result.affected === 0) {
      throw new NotFoundException(`Room con ID ${id} no encontrada para eliminar`);
    }
  }

  async FindByName(name: string): Promise<Room | null> {
    return await this.roomRepository.findOne({
      where: { roomName: name },
    });
  }

  async FindBySubject(subjectId: number): Promise<Room[]> {
    return await this.roomRepository.find({
      where: { subject: { id: subjectId } },
      relations: ['subject'],
      order: { roomNumber: 'ASC' },
    });
  }

  async FindBySubjectWithCaseCount(subjectId: number): Promise<any[]> {
    const rooms = await this.roomRepository
      .createQueryBuilder('room')
      .leftJoinAndSelect('room.caseFiles', 'caseFile')
      .where('room.subjectId = :subjectId', { subjectId })
      .andWhere('room.deletedAt IS NULL')
      .orderBy('room.roomNumber', 'ASC')
      .getMany();

    return rooms.map(room => {
      const totalCases = room.caseFiles?.length || 0;
      const delayedCases = room.caseFiles?.filter(cf => cf.isOverdue === true).length || 0;

      return {
        id: room.id,
        roomName: room.roomName,
        roomNumber: room.roomNumber,
        totalCases,
        delayedCases,
      };
    });
  }

  async FindAll(): Promise<Room[]> {
    const rooms = await this.roomRepository
      .createQueryBuilder('room')
      .leftJoinAndSelect('room.subject', 'subject')
      .where('room.deletedAt IS NULL')
      .orderBy('room.roomNumber', 'ASC')
      .getMany();
    return rooms;
  }
}