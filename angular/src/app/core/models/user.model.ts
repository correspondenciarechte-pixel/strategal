export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  permissions: UserPermission[];
  isEmailVerified: boolean;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  avatar?: string;
  phone?: string;
  department?: string;
  jobTitle?: string;
}

export type UserRole =
  | 'Socio'
  | 'Gerente'
  | 'Abogado'
  | 'Auxiliar jurídico'
  | 'Administración y tesorería'
  | 'Usuario invitado';

export interface UserPermission {
  resource: string;
  actions: PermissionAction[];
}

export type PermissionAction = 'create' | 'read' | 'update' | 'delete' | 'manage';

export interface RoleConfiguration {
  name: UserRole;
  displayName: string;
  permissions: UserPermission[];
  level: number; // Higher number = more permissions
  color: string; // For UI display
  icon: string; // Bootstrap icon
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username?: string | null;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role?: UserRole; // Optional, defaults to User
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;      
  pin: string;       
  newPassword: string; 
}


export interface VerifyEmailRequest {
  email: string;
  verificationCode: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatar?: string;
  department?: string;
  jobTitle?: string;
} 
