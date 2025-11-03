export interface Task {
  id: number;
  title: string;
  description: string;
  priority: SimplePriority | null;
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
  statusTask?: SimpleStatusTask | null;
  policiesAndProcedures?: string;
  instructions?: SimpleInstruction[];
  requirements?: TaskRequirement[];
  documents?: TaskDocument[];
  taskComments: TaskComment[];
}

export interface TaskComment {
  id: number;
  comment: string;
  createdAt: string;
  user: {
    id: number;
    firstName: string;
    lastName: string;
  };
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

export interface SimpleCaseFile {
  id: number;
  clientName?: string;
  module?: string;
  caseNumber?: string;
  client?: SimpleClient | null;
  authority?: SimpleAuthority | null;
  documents?: TaskDocument[];
}

export interface SimpleUser {
  id: number;
  fullName?: string;
  firstName?: string;
  lastName?: string;
}

export interface SimpleClient {
  id: number;
  name: string;
}

export interface SimpleAuthority {
  id: number;
  name: string;
  type?: string;
  isActive?: boolean;
}

export interface SimpleStatusTask {
  id: number;
  name: string;
  isActive?: boolean;
}

export interface SimplePriority {
  id: number;
  name: string;
  description?: string;
  color?: string;
  order?: number;
  isActive?: boolean;
}

export interface SimpleInstruction {
  id: number;
  title: string;
  description: string;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskDocument {
  id: number;
  type: string;
  category: string;
  folderLink?: string;
  isDelivered: boolean;
  observations?: string;
  createdAt: string;
  file?: TaskFile;
  documentType?: {
    id: number;
    name: string;
  };
}

export interface TaskFile {
  id: number;
  name: string;
  mime: string;
  url: string;
  weightBytes: string;
  tags?: string;
  createdAt: string;
}

export interface TaskDocumentFile {
  id: number;
  name: string;
  mime: string;
  url: string;
  weightBytes: string;
  tags?: string;
  createdAt: string;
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
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priorityId?: number;
  dueDate?: string;
  assignedToId?: number;
  politicasProcedimientos?: string;
  instructions?: any[];
  documentosApoyo?: File[];
  assignedById?: number;
}


export interface CreateTaskFormData {
  title: string;
  description?: string;
  priorityId?: string; // FormData siempre envía strings
  dueDate?: string;
  assignedToId?: string;
  politicasProcedimientos?: string;
  instructions?: any[]; // Array de objetos con title, description, order
  assignedById?: string;
}


export interface UpdateTaskDto {
  title?: string;
  description?: string;
  priority?: 'alta' | 'media' | 'baja';
  status?: 'pendiente' | 'en_progreso' | 'completada' | 'cancelada';
  dueDate?: string;
}