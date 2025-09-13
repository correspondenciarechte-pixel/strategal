export interface Task {
  id: number;
  title: string;
  description: string;
  priority: 'alta' | 'media' | 'baja';
  status: 'pendiente' | 'en_progreso' | 'completada' | 'cancelada';
  assignedTo?: number;
  createdBy: number;
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
  tags?: string[];
  category?: string;
  estimatedHours?: number;
  actualHours?: number;
  // Legal case specific fields
  caseIdentifier?: string;
  entity?: string;
  dueDay?: string;
}

export interface TaskCreateRequest {
  title: string;
  description: string;
  priority: 'alta' | 'media' | 'baja';
  assignedTo?: number;
  dueDate?: Date;
  tags?: string[];
  category?: string;
  estimatedHours?: number;
}

export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  priority?: 'alta' | 'media' | 'baja';
  status?: 'pendiente' | 'en_progreso' | 'completada' | 'cancelada';
  assignedTo?: number;
  dueDate?: Date;
  tags?: string[];
  category?: string;
  estimatedHours?: number;
  actualHours?: number;
}
