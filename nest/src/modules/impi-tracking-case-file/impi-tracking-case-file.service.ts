import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImpiTrackingCaseFile } from './entities/impi-tracking-case-file.entity';
import { CreateImpiTrackingCaseFileDto } from './dto/create-impi-tracking-case-file.dto';
import { UpdateImpiTrackingCaseFileDto } from './dto/update-impi-tracking-case-file.dto';
import { ImpiTrackingTable } from '../impi-tracking-tables/entities/impi-tracking-table.entity';


@Injectable()
export class ImpiTrackingCaseFileService {
  constructor(
    @InjectRepository(ImpiTrackingCaseFile)
    private readonly impiTrackingCaseFileRepository: Repository<ImpiTrackingCaseFile>,
    @InjectRepository(ImpiTrackingTable)
    private readonly impiTrackingTableRepository: Repository<ImpiTrackingTable>,
  ) {}

 
}

