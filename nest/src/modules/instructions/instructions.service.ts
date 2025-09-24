import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Instructions } from './instructions.entity';

@Injectable()
export class InstructionsService {
  constructor(
    @InjectRepository(Instructions)
    private instructionsRepository: Repository<Instructions>,
  ) {}

}
