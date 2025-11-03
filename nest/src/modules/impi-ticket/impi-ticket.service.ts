import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImpiTicket } from './impi-ticket.entity';

@Injectable()
export class ImpiTicketsService {
  constructor(
    @InjectRepository(ImpiTicket)
    private impiTicketsRepository: Repository<ImpiTicket>,
  ) {}

  async create(data: Partial<ImpiTicket>): Promise<ImpiTicket> {
    const newTicket = this.impiTicketsRepository.create(data);
    return this.impiTicketsRepository.save(newTicket);
  }

  async findAll(): Promise<ImpiTicket[]> {
    return this.impiTicketsRepository.find({ relations: ['impiCaseFile'] });
  }

  async findOne(id: number): Promise<ImpiTicket> {
    const ticket = await this.impiTicketsRepository.findOne({ where: { id }, relations: ['impiCaseFile'] });
    if (!ticket) {
      throw new NotFoundException(`ImpiTicket with ID ${id} not found`);
    }
    return ticket;
  }

  async update(id: number, data: Partial<ImpiTicket>): Promise<ImpiTicket> {
    const ticket = await this.findOne(id);
    this.impiTicketsRepository.merge(ticket, data);
    return this.impiTicketsRepository.save(ticket);
  }

  async remove(id: number): Promise<void> {
    const result = await this.impiTicketsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`ImpiTicket with ID ${id} not found`);
    }
  }
}