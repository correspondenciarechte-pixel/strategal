export interface Task {
  id: number;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  assignedTo: SimpleUser | null;
  assignedBy: SimpleUser | null;
  createdBy: number;
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
  tags?: string[];
  category?: string;
  estimatedHours?: number;
  actualHours?: number;
  caseIdentifier?: string;
  entity?: string;
  dueDay?: string;
  caseFile: SimpleCaseFile | null;
  requirements?: TaskRequirement[];
  documents?: TaskDocument[];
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

export interface TaskFile {
  id: number;
  name: string;
  url: string;
  mime: string;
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

export interface SimpleCaseFile {
  id: number;
  clientName?: string;
  module?: string;
  caseNumber?: string;
  client?: SimpleClient | null;
  documents?: TaskDocument[];
}

export interface SimpleUser {
  id: number;
  fullName?: string;
}

export interface SimpleClient {
  id: number;
  name: string;
}

export interface TaskDocument {
  id: number;
  type: string;
  category: string;
  folderLink?: string;
  isDelivered: boolean;
  observations?: string;
  createdAt: string;
  files?: TaskFile[];
}

export interface TaskRequirement {
  id: string;
  name: string;
  description: string;
  isCompleted: boolean;
  fileUrl?: string;
  fileName?: string;
}

// ===============================================================
// DTOs
// ===============================================================

export interface CreateTaskDto {
  title: string;
  description?: string;
  priority: 'alta' | 'media' | 'baja';
  status: 'pendiente' | 'en_progreso' | 'completada' | 'cancelada';
  dueDate?: string;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  priority?: 'alta' | 'media' | 'baja';
  status?: 'pendiente' | 'en_progreso' | 'completada' | 'cancelada';
  dueDate?: string;
}