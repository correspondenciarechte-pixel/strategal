import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskComments } from './task-comments.entity';

@Injectable()
export class TaskCommentsService {
  constructor(
    @InjectRepository(TaskComments)
    private taskCommentsRepository: Repository<TaskComments>,
  ) {}

}
