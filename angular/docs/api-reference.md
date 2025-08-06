# API Reference

## 📋 Services Overview

This document provides comprehensive API documentation for all services in the Angular Auth Template, following **Jarabesoft Coding Standards v1.2.0**.

## 🔐 Authentication Services

### **AuthService**

**Location**: `src/app/core/services/auth.service.ts`

**Purpose**: Central authentication state management with Angular 19 Signals.

#### **Public Properties (Signals)**

```typescript
// ✅ Readonly Signals - Jarabesoft Standard: descriptive names
public readonly currentUser: ReadonlySignal<User | null>
public readonly isAuthenticated: ReadonlySignal<boolean>
public readonly isLoading: ReadonlySignal<boolean>
public readonly userFullName: ReadonlySignal<string>
public readonly isEmailVerified: ReadonlySignal<boolean>
```

#### **Public Methods**

##### **Login(credentials: LoginRequest): Observable<ApiResponse<AuthResponse>>**

Authenticates user with email and password.

**Parameters**:
- `credentials`: LoginRequest object containing email and password

**Returns**: Observable with authentication response

**Example Usage**:
```typescript
const credentials: LoginRequest = {
    email: 'user@example.com',
    password: 'SecurePassword123!'
};

this.authService.Login(credentials)
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
        next: (response) => {
            if (response.success) {
                this.router.navigate(['/dashboard']);
            }
        },
        error: (error) => {
            this.handleLoginError(error);
        }
    });
```

##### **Register(userData: RegisterRequest): Observable<ApiResponse<AuthResponse>>**

Creates new user account.

##### **Logout(): Observable<ApiResponse<any>>**

Logs out current user and clears authentication state.

##### **ForgotPassword(data: ForgotPasswordRequest): Observable<ApiResponse<any>>**

Initiates password recovery process.

##### **ResetPassword(data: ResetPasswordRequest): Observable<ApiResponse<any>>**

Resets user password with token.

##### **VerifyEmail(data: VerifyEmailRequest): Observable<ApiResponse<any>>**

Verifies user email with verification code.

##### **ResendVerificationCode(email: string): Observable<ApiResponse<any>>**

Resends email verification code.

##### **GetToken(): string | null**

Retrieves current authentication token.

##### **GetCurrentUser(): User | null**

Legacy method for getting current user (deprecated - use `currentUser` signal instead).

---

### **ApiService**

**Location**: `src/app/core/services/api.service.ts`

**Purpose**: Generic HTTP client service for API communication.

#### **Public Methods**

##### **Get<T>(endpoint: string, params?: any): Observable<ApiResponse<T>>**

Performs HTTP GET request.

##### **Post<T>(endpoint: string, data?: any): Observable<ApiResponse<T>>**

Performs HTTP POST request.

##### **Put<T>(endpoint: string, data?: any): Observable<ApiResponse<T>>**

Performs HTTP PUT request.

##### **Patch<T>(endpoint: string, data?: any): Observable<ApiResponse<T>>**

Performs HTTP PATCH request.

##### **Delete<T>(endpoint: string): Observable<ApiResponse<T>>**

Performs HTTP DELETE request.

---

### **LoadingService**

**Location**: `src/app/core/services/loading.service.ts`

**Purpose**: Global loading state management with Angular 19 Signals.

#### **Public Properties**

```typescript
// ✅ Signal-based loading state
public readonly isLoading: ReadonlySignal<boolean>
public readonly activeRequestsCount: ReadonlySignal<number>
```

#### **Public Methods**

##### **Show(): void**

Increments active request counter and shows loading indicator.

##### **Hide(): void**

Decrements active request counter and hides loading indicator when counter reaches zero.

##### **Reset(): void**

Resets loading counter to zero (emergency reset).

---

## 📢 Notification Services

### **ToastService** 🆕

**Location**: `src/app/core/services/toast.service.ts`

**Purpose**: Global toast notification system with Angular 19 Signals and automatic lifecycle management.

#### **Public Properties (Signals)**

```typescript
// ✅ Readonly Signals - Jarabesoft Standard: descriptive names
public readonly activeToasts: ReadonlySignal<Toast[]>
public readonly toastCount: ReadonlySignal<number>
public readonly hasActiveToasts: ReadonlySignal<boolean>
public readonly isMaxToastsReached: ReadonlySignal<boolean>
```

#### **Public Methods**

##### **ShowSuccess(message: string, title?: string, duration?: number): string**

Displays a success toast notification.

**Parameters**:
- `message`: Main notification message (required)
- `title`: Optional notification title
- `duration`: Optional custom duration in milliseconds (default: 5000ms)

**Returns**: Unique toast ID string

**Example Usage**:
```typescript
// ✅ Basic success notification
const toastId = this.toastService.ShowSuccess('User created successfully!');

// ✅ Success with title
this.toastService.ShowSuccess(
    'Your profile has been updated with the latest information',
    'Profile Updated'
);

// ✅ Success with custom duration (10 seconds)
this.toastService.ShowSuccess(
    'File uploaded successfully',
    'Upload Complete',
    10000
);
```

##### **ShowError(message: string, title?: string, duration?: number): string**

Displays an error toast notification.

**Parameters**:
- `message`: Error message to display (required)
- `title`: Optional error title (default: "Error")
- `duration`: Optional custom duration (default: 5000ms)

**Example Usage**:
```typescript
// ✅ Basic error notification
this.toastService.ShowError('Failed to save changes');

// ✅ Error with custom title
this.toastService.ShowError(
    'Invalid credentials provided',
    'Login Failed'
);

// ✅ Error handling in catch block
.catch(error => {
    this.toastService.ShowError(
        error.error?.message || 'An unexpected error occurred',
        'Operation Failed'
    );
});
```

##### **ShowWarning(message: string, title?: string, duration?: number): string**

Displays a warning toast notification.

**Example Usage**:
```typescript
// ✅ Form validation warning
this.toastService.ShowWarning(
    'Please fill in all required fields correctly',
    'Form Validation'
);

// ✅ Session timeout warning
this.toastService.ShowWarning(
    'Your session will expire in 5 minutes',
    'Session Timeout'
);
```

##### **ShowInfo(message: string, title?: string, duration?: number): string**

Displays an informational toast notification.

**Example Usage**:
```typescript
// ✅ Process status info
this.toastService.ShowInfo(
    'Your data export is being prepared...',
    'Processing'
);

// ✅ Feature announcement
this.toastService.ShowInfo(
    'New features are now available in your dashboard',
    'What\'s New'
);
```

##### **CreateToast(toastRequest: CreateToastRequest): string**

Creates a custom toast with full configuration options.

**Parameters**:
- `toastRequest`: CreateToastRequest object with complete configuration

**Example Usage**:
```typescript
// ✅ Custom toast configuration
const toastId = this.toastService.CreateToast({
    message: 'Custom notification message',
    type: 'info',
    title: 'Custom Title',
    duration: 8000,
    isCloseable: true
});
```

##### **RemoveToast(toastId: string): void**

Manually removes a specific toast by ID.

**Example Usage**:
```typescript
// ✅ Remove specific toast
const toastId = this.toastService.ShowInfo('Processing...');
// Later...
this.toastService.RemoveToast(toastId);
```

##### **RemoveAllToasts(): void**

Removes all active toast notifications.

**Example Usage**:
```typescript
// ✅ Clear all notifications
this.toastService.RemoveAllToasts();
```

##### **GetToastById(toastId: string): Toast | undefined**

Retrieves a specific toast by its ID.

##### **UpdateToastVisibility(toastId: string, isVisible: boolean): void**

Updates the visibility state of a specific toast.

##### **HasErrorToasts(): boolean**

Checks if there are any active error toast notifications.

##### **HasSuccessToasts(): boolean**

Checks if there are any active success toast notifications.

##### **GetToastsByType(toastType: ToastType): Toast[]**

Returns all active toasts of a specific type.

**Example Usage**:
```typescript
// ✅ Get all error toasts
const errorToasts = this.toastService.GetToastsByType('error');

// ✅ Check for specific toast types
if (this.toastService.HasErrorToasts()) {
    console.log('There are active error notifications');
}
```

##### **GetVisibleToasts(): Toast[]**

Returns all currently visible toast notifications.

#### **Private Methods (Jarabesoft Standards)**

```typescript
// ✅ PascalCase private methods with descriptive names
private ShouldLimitToasts(): boolean
private ShouldAutoCloseToast(toast: Toast): boolean
private RemoveOldestToast(): void
private AddToastToList(newToast: Toast): void
private ScheduleToastRemoval(toastId: string, duration: number): void
private GenerateToastId(): string

// ✅ Encapsulated predicates for reusable logic
private readonly HasToastTypePredicate = (toastType: ToastType) => boolean
```

#### **Configuration**

```typescript
// ✅ Default toast configuration
interface ToastConfiguration {
    defaultDuration: 5000,        // 5 seconds
    maxToasts: 5,                 // Maximum simultaneous toasts
    position: 'top-right',        // Toast position
    enableAutoClose: true,        // Auto-close functionality
    enableCloseButton: true       // Show close button
}
```

---

## 🔒 Security Services

### **AuthGuard (Functional)**

**Location**: `src/app/core/guards/auth.guard.ts`

**Purpose**: Protects routes requiring authentication.

```typescript
// ✅ Functional Guard - Angular 19 best practice
export const authGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (authService.isAuthenticated()) {
        return true;
    } else {
        router.navigate(['/auth/login']);
        return false;
    }
};
```

### **GuestGuard (Functional)**

**Location**: `src/app/core/guards/guest.guard.ts`

**Purpose**: Redirects authenticated users away from auth pages.

---

## 🌐 HTTP Interceptors

### **LoadingInterceptor (Functional)**

**Location**: `src/app/core/interceptors/loading.interceptor.ts`

**Purpose**: Manages global loading state for HTTP requests.

---

## 📊 Data Models

### **User Model**

**Location**: `src/app/core/models/user.model.ts`

```typescript
export interface User {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    isEmailVerified: boolean;
    createdAt: string;
    updatedAt: string;
    lastLoginAt?: string;
    avatar?: string;
    phone?: string;
}
```

### **Toast Models** 🆕

**Location**: `src/app/core/models/toast.model.ts`

```typescript
export interface Toast {
    id: string;
    message: string;
    type: ToastType;
    title?: string;
    duration?: number;
    timestamp: Date;
    isVisible: boolean;
    isCloseable: boolean;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface CreateToastRequest {
    message: string;
    type: ToastType;
    title?: string;
    duration?: number;
    isCloseable?: boolean;
}

export interface ToastConfiguration {
    defaultDuration: number;
    maxToasts: number;
    position: ToastPosition;
    enableAutoClose: boolean;
    enableCloseButton: boolean;
}

export type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
```

### **Request Models**

```typescript
export interface LoginRequest {
    email: string;
    password: string;
}

export interface RegisterRequest {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
}

export interface ForgotPasswordRequest {
    email: string;
}

export interface ResetPasswordRequest {
    token: string;
    newPassword: string;
}

export interface VerifyEmailRequest {
    email: string;
    verificationCode: string;
}
```

### **Response Models**

```typescript
export interface AuthResponse {
    user: User;
    token: string;
    refreshToken: string;
    expiresIn: number;
}

export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    message: string;
    errors?: string[];
    timestamp: string;
}
```

---

## 🔧 Service Usage Examples

### **Complete Authentication Flow with Toast Notifications**

```typescript
@Component({...})
export class LoginComponent {
    private readonly authService = inject(AuthService);
    private readonly toastService = inject(ToastService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    
    // ✅ Using AuthService with ToastService integration
    protected PerformLogin(): void {
        const credentials: LoginRequest = {
            email: this.loginForm.value.email,
            password: this.loginForm.value.password
        };
        
        // ✅ Show loading toast
        const loadingToastId = this.toastService.ShowInfo(
            'Signing you in...',
            'Please wait'
        );
        
        this.authService.Login(credentials)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (response) => {
                    // ✅ Remove loading toast
                    this.toastService.RemoveToast(loadingToastId);
                    
                    if (response.success) {
                        // ✅ Show success toast
                        this.toastService.ShowSuccess(
                            'Login successful! Redirecting to dashboard...',
                            'Welcome back!'
                        );
                        this.router.navigate(['/dashboard']);
                    } else {
                        // ✅ Show error toast
                        this.toastService.ShowError(
                            response.message || 'Login failed',
                            'Authentication Error'
                        );
                    }
                },
                error: (error) => {
                    // ✅ Remove loading toast and show error
                    this.toastService.RemoveToast(loadingToastId);
                    this.toastService.ShowError(
                        error.error?.message || 'Network connection error',
                        'Connection Failed'
                    );
                }
            });
    }
}
```

### **Form Validation with Toast Feedback**

```typescript
export class RegistrationComponent {
    private readonly toastService = inject(ToastService);
    
    protected ValidateAndSubmit(): void {
        // ✅ Form validation with toast warnings
        if (!this.registrationForm.valid) {
            const invalidFields = this.GetInvalidFieldNames();
            
            this.toastService.ShowWarning(
                `Please correct the following fields: ${invalidFields.join(', ')}`,
                'Form Validation Error'
            );
            return;
        }
        
        // ✅ Password validation
        if (!this.IsPasswordStrong(this.registrationForm.value.password)) {
            this.toastService.ShowWarning(
                'Password must contain uppercase, lowercase, number and special character',
                'Weak Password'
            );
            return;
        }
        
        // ✅ Terms acceptance
        if (!this.registrationForm.value.acceptTerms) {
            this.toastService.ShowWarning(
                'You must accept the terms and conditions to continue',
                'Terms Required'
            );
            return;
        }
        
        this.SubmitRegistration();
    }
}
```

### **Bulk Operations with Toast Progress**

```typescript
export class DataManagementComponent {
    private readonly toastService = inject(ToastService);
    
    protected ProcessBulkOperation(): void {
        const totalItems = this.selectedItems.length;
        let processedItems = 0;
        
        // ✅ Initial progress toast
        const progressToastId = this.toastService.ShowInfo(
            `Processing ${totalItems} items...`,
            'Bulk Operation',
            0 // Don't auto-close
        );
        
        this.selectedItems.forEach((item, index) => {
            this.ProcessSingleItem(item).subscribe({
                next: () => {
                    processedItems++;
                    
                    if (processedItems === totalItems) {
                        // ✅ Remove progress toast and show completion
                        this.toastService.RemoveToast(progressToastId);
                        this.toastService.ShowSuccess(
                            `Successfully processed all ${totalItems} items`,
                            'Bulk Operation Complete'
                        );
                    }
                },
                error: (error) => {
                    // ✅ Show error but continue processing
                    this.toastService.ShowError(
                        `Failed to process item: ${item.name}`,
                        'Processing Error'
                    );
                }
            });
        });
    }
}
```

### **Real-time Notifications**

```typescript
export class NotificationComponent {
    private readonly toastService = inject(ToastService);
    private readonly webSocketService = inject(WebSocketService);
    
    ngOnInit(): void {
        // ✅ Listen for real-time notifications
        this.webSocketService.notifications$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(notification => {
                switch (notification.type) {
                    case 'new_message':
                        this.toastService.ShowInfo(
                            notification.message,
                            'New Message'
                        );
                        break;
                        
                    case 'system_alert':
                        this.toastService.ShowWarning(
                            notification.message,
                            'System Alert'
                        );
                        break;
                        
                    case 'error':
                        this.toastService.ShowError(
                            notification.message,
                            'System Error'
                        );
                        break;
                        
                    default:
                        this.toastService.ShowInfo(
                            notification.message,
                            'Notification'
                        );
                }
            });
    }
}
```

---

**All services follow Jarabesoft Coding Standards v1.2.0 and Angular 19 best practices** ✅ 