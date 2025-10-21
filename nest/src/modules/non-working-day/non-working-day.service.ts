import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NonWorkingDay } from './non-working-day.entity';
import { CreateNonWorkingDayDto } from './dto/create-non-working-day.dto';

@Injectable()
export class NonWorkingDaysService {

  constructor(
    @InjectRepository(NonWorkingDay)
    private readonly nonWorkingDayRepository: Repository<NonWorkingDay>,
  ) {}

  GetByAuthorityId(authorityId: number): Promise<NonWorkingDay[]> {
    return this.nonWorkingDayRepository.find({ where: { authorityId }, order: { date: 'ASC' } });
  }

  Create(createDto: CreateNonWorkingDayDto): Promise<NonWorkingDay> {
    const newDay = this.nonWorkingDayRepository.create({
        ...createDto,
        date: new Date(createDto.date),
    });
    return this.nonWorkingDayRepository.save(newDay);
  }

  async Delete(id: number): Promise<void> {
    const result = await this.nonWorkingDayRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Día no laboral con ID ${id} no encontrado.`);
    }
  }
}