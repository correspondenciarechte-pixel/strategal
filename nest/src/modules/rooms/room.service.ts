import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from './room.entity';
import { Subject } from '../subject/subject.entity';

@Injectable()
export class RoomService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
  ) {}

  async Create(roomName: string, roomNumber: number, subject: Subject): Promise<Room> {
    const room = this.roomRepository.create({
      roomName,
      roomNumber,
      subject,
    });
    return await this.roomRepository.save(room);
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
    return await this.roomRepository.find({
      relations: ['subject'],
      order: { roomNumber: 'ASC' },
    });
  }
}