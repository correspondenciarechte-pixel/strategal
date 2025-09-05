import { Request } from 'express';
import { User } from '../../modules/users/users.entity';

export interface CustomRequest extends Request {
  user: User;
}
