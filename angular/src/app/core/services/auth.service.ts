// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, Observable, of, tap } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import {
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    User,
    UserRole,
    VerifyEmailRequest
} from '../models/user.model';
import { ApiService } from './api.service';
import { RoleService } from './role.service';
import { ToastService } from './toast.service';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    // ✅ Dependency Injection using inject() - Angular 19 best practice
    private readonly apiService = inject(ApiService);
    private readonly roleService = inject(RoleService);
    private readonly toastService = inject(ToastService);
    private readonly router = inject(Router);

    // ✅ Signals for reactive state - Angular 19 feature
    private readonly _currentUser = signal<User | null>(null);
    private readonly _isAuthenticated = signal<boolean>(false);
    private readonly _isLoading = signal<boolean>(false);

    // ✅ Public readonly signals
    public readonly currentUser = this._currentUser.asReadonly();
    public readonly isAuthenticated = this._isAuthenticated.asReadonly();
    public readonly isLoading = this._isLoading.asReadonly();

    // ✅ Computed signals for derived values
    public readonly userFullName = computed(() => {
        const user = this._currentUser();
        return user ? `${user.firstName} ${user.lastName}` : '';
    });

    public readonly isEmailVerified = computed(() => {
        const user = this._currentUser();
        return user?.isEmailVerified ?? false;
    });

    public readonly userRole = computed(() => {
        const user = this._currentUser();
        return user?.role || 'User';
    });

    public readonly userRoleDisplay = computed(() => {
        const role = this.userRole();
        return this.roleService.GetRoleDisplayName(role);
    });

    public readonly userRoleColor = computed(() => {
        const role = this.userRole();
        return this.roleService.GetRoleColor(role);
    });

    public readonly userRoleIcon = computed(() => {
        const role = this.userRole();
        return this.roleService.GetRoleIcon(role);
    });

    // ✅ Role-based computed properties - Fixed: these are already computed signals
    public readonly isSuperAdmin = this.roleService.isSuperAdmin;
    public readonly isAdmin = this.roleService.isAdmin;
    public readonly isUser = this.roleService.isUser;
    public readonly isAdminOrHigher = this.roleService.isAdminOrHigher;

    constructor() {
        this.InitializeAuth();
    }

    // ✅ Jarabesoft Standard: PascalCase public methods with action names
    public Login(credentials: LoginRequest): Observable<ApiResponse<AuthResponse>> {
        // ✅ Let LoadingInterceptor handle global loading - no duplicate loading
        return this.apiService.Post<AuthResponse>('auth/login', credentials)
            .pipe(
                tap(response => {
                    if (response.success && response.data) {
                        this.SetAuthData(response.data);

                        // ✅ Role-based welcome message
                        const roleDisplay = this.roleService.GetRoleDisplayName(response.data.user.role);
                        this.toastService.ShowSuccess(
                            `Welcome back, ${response.data.user.firstName}!`,
                            `Logged in as ${roleDisplay}`
                        );
                    }
                })
            );
    }

    public Register(userData: RegisterRequest): Observable<ApiResponse<AuthResponse>> {
        // ✅ Let LoadingInterceptor handle global loading - no duplicate loading
        return this.apiService.Post<AuthResponse>('auth/register', userData)
            .pipe(
                tap(response => {
                    if (response.success && response.data) {
                        this.SetAuthData(response.data);

                        this.toastService.ShowSuccess(
                            'Registration successful! Welcome to the platform.',
                            'Account Created'
                        );
                    }
                })
            );
    }

    public Logout(): Observable<ApiResponse<any>> {
        // ✅ Let LoadingInterceptor handle global loading - no duplicate loading
        return this.apiService.Post('auth/logout')
            .pipe(
                tap(() => {
                    this.ClearAuthData();
                    this.toastService.ShowInfo(
                        'You have been logged out successfully',
                        'Goodbye!'
                    );
                }),
                catchError(error => {
                    // ✅ Force local logout even if server error
                    this.ClearAuthData();
                    // ✅ Return proper ApiResponse structure with timestamp
                    return of({
                        success: true,
                        message: 'Logged out locally',
                        timestamp: new Date().toISOString()
                    });
                })
            );
    }

    public ForgotPassword(data: ForgotPasswordRequest): Observable<ApiResponse<any>> {
        return this.apiService.Post('auth/forgot-password', data);
    }

    public ResetPassword(data: ResetPasswordRequest): Observable<ApiResponse<any>> {
        return this.apiService.Post('auth/reset-password', data);
    }

    public VerifyEmail(data: VerifyEmailRequest): Observable<ApiResponse<any>> {
        return this.apiService.Post('auth/verify-email', data)
            .pipe(
                tap(response => {
                    if (response.success) {
                        // ✅ Update current user email verification status
                        this.UpdateCurrentUserEmailStatus(true);
                    }
                })
            );
    }

    public ResendVerificationCode(email: string): Observable<ApiResponse<any>> {
        return this.apiService.Post('auth/resend-verification', { email });
    }

    public RefreshToken(): Observable<ApiResponse<AuthResponse>> {
        const refreshToken = this.GetRefreshToken();
        if (!refreshToken) {
            this.ClearAuthData();
            // ✅ Return proper ApiResponse structure with timestamp
            return of({
                success: false,
                message: 'No refresh token available',
                timestamp: new Date().toISOString()
            });
        }

        return this.apiService.Post<AuthResponse>('auth/refresh', { refreshToken })
            .pipe(
                tap(response => {
                    if (response.success && response.data) {
                        this.SetAuthData(response.data);
                    } else {
                        this.ClearAuthData();
                    }
                }),
                catchError(error => {
                    this.ClearAuthData();
                    throw error;
                })
            );
    }

    public GetToken(): string | null {
        return localStorage.getItem('auth_token');
    }

    public GetCurrentUser(): User | null {
        return this._currentUser();
    }

    public HasRole(role: UserRole): boolean {
        return this.roleService.userRole() === role;
    }

    public HasPermission(resource: string, action: string): boolean {
        return this.roleService.HasPermission(resource, action as any);
    }

    public CanAccessAdminPanel(): boolean {
        return this.roleService.isAdminOrHigher();
    }

    public CanManageUsers(): boolean {
        return this.roleService.CanManageUsers();
    }

    public CanManageRole(targetRole: UserRole): boolean {
        return this.roleService.CanManageRole(targetRole);
    }

    // ✅ Jarabesoft Standard: PascalCase private methods with descriptive names
    private InitializeAuth(): void {
        const storedUser = this.GetStoredUser();
        const token = this.GetToken();

        if (storedUser && token) {
            this._currentUser.set(storedUser);
            this._isAuthenticated.set(true);
            this.roleService.SetCurrentUser(storedUser);
        }
    }

    private SetAuthData(authData: AuthResponse): void {
        const { user, token, refreshToken } = authData;

        this._currentUser.set(user);
        this._isAuthenticated.set(true);
        this.roleService.SetCurrentUser(user);

        localStorage.setItem('auth_token', token);
        localStorage.setItem('refresh_token', refreshToken);
        localStorage.setItem('current_user', JSON.stringify(user));
    }

    private ClearAuthData(): void {
        this._currentUser.set(null);
        this._isAuthenticated.set(false);
        this.roleService.SetCurrentUser(null);

        localStorage.removeItem('auth_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('current_user');
    }

    private UpdateCurrentUserEmailStatus(isVerified: boolean): void {
        const currentUser = this._currentUser();
        if (currentUser) {
            const updatedUser = { ...currentUser, isEmailVerified: isVerified };
            this._currentUser.set(updatedUser);
            this.roleService.SetCurrentUser(updatedUser);
            this.UpdateStoredUser(updatedUser);
        }
    }

    private UpdateStoredUser(user: User): void {
        localStorage.setItem('current_user', JSON.stringify(user));
    }

    private GetStoredUser(): User | null {
        try {
            const storedUser = localStorage.getItem('current_user');
            return storedUser ? JSON.parse(storedUser) : null;
        } catch {
            return null;
        }
    }

    private GetRefreshToken(): string | null {
        return localStorage.getItem('refresh_token');
    }
} 