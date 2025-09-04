import { Injectable, NotFoundException } from '@nestjs/common';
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
}