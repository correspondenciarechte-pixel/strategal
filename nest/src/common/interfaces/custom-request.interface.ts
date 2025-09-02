import { Request } from 'express';

interface UserPayload {
  id: number;
  email: string;
}

export interface CustomRequest extends Request {
  user: UserPayload;
}