import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { User, RegisterRequest, UpdateProfileRequest } from '@app/core/models/user.model';
import { ApiService } from './api.service';
import { ApiResponse } from '@app/core/models/api-response.model';

export interface UserSearchResponse {
  success: boolean;
  message: string;
  data: User[];
  timestamp: string;
}

export interface CreateUserDto {
  username?: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role?: string;
}

export interface UpdateUserDto {
  username?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  emailVerified?: boolean;
  active?: boolean;
  colorHex?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  private readonly ApiService = inject(ApiService);
  private readonly usersEndpoint = 'users';

  /**
   * Get all users from the system
   * @returns Observable<User[]> - Array of all users
   */
  GetAllUsers(): Observable<User[]> {
    return this.ApiService.Get<any>(`${this.usersEndpoint}/GetAllUsersBySearch`).pipe(
      map((response: ApiResponse<any>) => {
        const users = response.data ?? [];
        return users.map((user: any) => this.mapBackendUserToFrontend(user));
      })
    );
  }

  /**
   * Map backend user response to frontend User model
   * @param backendUser - User data from backend
   * @returns User - Mapped user object
   */
  private mapBackendUserToFrontend(backendUser: any): User {
    return {
      id: backendUser.id?.toString() || '',
      firstName: backendUser.firstName || '',
      lastName: backendUser.lastName || '',
      email: backendUser.email || '',
      role: backendUser.role || 'Usuario invitado',
      permissions: backendUser.permissions || [],
      isEmailVerified: backendUser.emailVerified || false,
      isActive: backendUser.active !== undefined ? backendUser.active : true,
      createdAt: backendUser.createdAt || new Date().toISOString(),
      updatedAt: backendUser.updatedAt || new Date().toISOString(),
      lastLoginAt: backendUser.lastLoginAt || undefined,
      avatar: backendUser.avatar || undefined,
      phone: backendUser.phone || undefined,
      department: backendUser.department || undefined,
      jobTitle: backendUser.jobTitle || undefined
    };
  }

  /**
   * Search users by search term
   * @param searchTerm - Search query string
   * @param limit - Optional limit for results (default: 20)
   * @returns Observable<User[]> - Array of matching users
   */
  SearchUsers(searchTerm: string, limit?: number): Observable<User[]> {
    const params = this.buildSearchParams(searchTerm, limit);
    return this.ApiService.Get<any>(`${this.usersEndpoint}/GetAllUsersBySearch`, params).pipe(
      map((response: ApiResponse<any>) => {
        const users = response.data ?? [];
        return users.map((user: any) => this.mapBackendUserToFrontend(user));
      })
    );
  }

  /**
   * Get a specific user by ID
   * @param id - User ID
   * @returns Observable<User> - User details
   */
  GetUserById(id: number): Observable<User> {
    return this.ApiService.Get<User>(`${this.usersEndpoint}/${id}`).pipe(
      map((response: ApiResponse<User>) => {
        if (!response.data) {
          throw new Error(`El usuario con ID ${id} no se encontró en la respuesta de la API.`);
        }
        return response.data;
      })
    );
  }

  /**
   * Create a new user
   * Note: Uses auth/Register endpoint as per backend convention
   * @param userData - User creation data
   * @returns Observable<any> - Created user with auth tokens
   */
  CreateUser(userData: CreateUserDto): Observable<any> {
    return this.ApiService.Post<any>('auth/Register', userData).pipe(
      map((response: ApiResponse<any>) => {
        if (!response.data) {
          throw new Error('La respuesta de la API para la creación del usuario no contiene datos.');
        }
        return response.data;
      })
    );
  }

  /**
   * Update an existing user
   * @param id - User ID
   * @param userData - Updated user data
   * @returns Observable<any> - Update confirmation
   */
  UpdateUser(id: number, userData: UpdateUserDto): Observable<any> {
    return this.ApiService.Put<any>(`${this.usersEndpoint}/${id}`, userData).pipe(
      map((response: ApiResponse<any>) => {
        if (!response.success) {
          throw new Error(`La respuesta de la API para la actualización del usuario con ID ${id} falló.`);
        }
        return response;
      })
    );
  }

  /**
   * Delete a user from the system
   * @param id - User ID
   * @returns Observable<any> - Deletion confirmation
   */
  DeleteUser(id: number): Observable<any> {
    return this.ApiService.Delete<any>(`${this.usersEndpoint}/${id}`).pipe(
      map((response: ApiResponse<any>) => {
        if (!response.success) {
          throw new Error(`La respuesta de la API para la eliminación del usuario con ID ${id} falló.`);
        }
        return response;
      })
    );
  }

  /**
   * Get paginated users from backend
   * @param params - Pagination parameters
   * @returns Observable<ApiResponse<any>> - Paginated response with meta
   */
  GetUsersPaginated(params: { 
    page?: number; 
    limit?: number; 
    search?: string; 
    sortBy?: string; 
    sortOrder?: string;
    role?: string;
    active?: boolean;
  }): Observable<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.search && params.search.trim()) queryParams.append('search', params.search.trim());
    if (params.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder);
    if (params.role) queryParams.append('role', params.role);
    if (params.active !== undefined) queryParams.append('active', params.active.toString());
    
    const queryString = queryParams.toString();
    const endpoint = queryString 
      ? `${this.usersEndpoint}/paginated?${queryString}` 
      : `${this.usersEndpoint}/paginated`;
    
    return this.ApiService.Get<any>(endpoint);
  }

  /**
   * Build search parameters for user queries
   * @param search - Search term
   * @param limit - Optional result limit
   * @returns Object with query parameters
   */
  private buildSearchParams(search: string, limit?: number): { [key: string]: string } {
    const params: { [key: string]: string } = {};
    
    if (search) {
      params['search'] = search;
    }
    
    if (limit) {
      params['limit'] = limit.toString();
    }
    
    return params;
  }
}
