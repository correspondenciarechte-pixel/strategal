# Component Guide

## 📋 Component Overview

This document provides detailed information about all components in the Angular Auth Template, built following **Jarabesoft Coding Standards v1.2.0**.

## 🗂 Component Hierarchy

```
AppComponent
├── NavbarComponent
├── LoadingSpinnerComponent
├── ToastComponent
└── RouterOutlet
    ├── Auth Feature Components
    │   ├── LoginComponent
    │   ├── RegisterComponent  
    │   ├── ForgotPasswordComponent
    │   ├── ResetPasswordComponent
    │   └── VerifyEmailComponent
    ├── DashboardComponent
    ├── PrivacyPolicyComponent
    └── NotFoundComponent
```

## 🔧 Core Components

### **AppComponent**

**Purpose**: Root application component with global layout structure.

**Location**: `src/app/app.component.ts`

**Jarabesoft Standards Applied**:
- ✅ PascalCase class name
- ✅ English comments
- ✅ OnPush change detection

```typescript
@Component({
    selector: 'app-root',
    standalone: true,
    imports: [CommonModule, RouterOutlet, NavbarComponent, LoadingSpinnerComponent, ToastComponent],
    template: `
        <app-navbar />
        <main class="main-content">
            <router-outlet />
        </main>
        <app-loading-spinner />
        <app-toast />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
    title = 'angular-auth-template';
}
```

### **NavbarComponent**

**Purpose**: Global navigation with authentication state awareness.

**Location**: `src/app/shared/components/navbar/navbar.component.ts`

**Key Features**:
- Dynamic menu based on authentication state
- User profile dropdown
- Logout functionality

**Jarabesoft Standards Applied**:
```typescript
export class NavbarComponent {
    // ✅ Dependency injection with inject()
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    // ✅ Signals for reactive state
    protected readonly isAuthenticated = this.authService.isAuthenticated;
    protected readonly currentUser = this.authService.currentUser;
    protected readonly userFullName = this.authService.userFullName;

    // ✅ PascalCase method names
    protected Logout(): void {
        this.authService.Logout()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => this.router.navigate(['/auth/login']),
                error: (error) => {
                    console.error('Logout error:', error);
                    this.router.navigate(['/auth/login']);
                }
            });
    }
}
```

**Template Features**:
```html
<nav class="navbar navbar-expand-lg navbar-dark navbar-custom">
    <!-- ✅ New Angular 19 Control Flow -->
    @if (isAuthenticated()) {
        <li class="nav-item dropdown">
            <!-- User menu -->
        </li>
    } @else {
        <!-- Guest menu -->
    }
</nav>
```

### **LoadingSpinnerComponent**

**Purpose**: Global loading indicator with Signal-based state management.

**Location**: `src/app/shared/components/loading-spinner/loading-spinner.component.ts`

```typescript
@Component({
    selector: 'app-loading-spinner',
    standalone: true,
    imports: [CommonModule],
    template: `
        @if (loadingService.isLoading()) {
            <div class="loading-overlay">
                <div class="loading-spinner">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    <p class="mt-3 text-muted">Loading...</p>
                </div>
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoadingSpinnerComponent {
    // ✅ Signal-based loading state
    protected readonly loadingService = inject(LoadingService);
}
```

### **ToastComponent** 🆕

**Purpose**: Global toast notification system with Angular 19 Signals and animations.

**Location**: `src/app/shared/components/toast/toast.component.ts`

**Key Features**:
- Multiple toast types (success, error, warning, info)
- Auto-close with progress bar visualization
- Responsive design with mobile support
- Accessibility support (ARIA labels, screen reader friendly)
- Animation support with reduce-motion preference

**Jarabesoft Standards Applied**:
```typescript
@Component({
    selector: 'app-toast',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './toast.component.html',
    styleUrls: ['./toast.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    animations: [
        trigger('toastAnimation', [
            transition(':enter', [
                style({ transform: 'translateX(100%)', opacity: 0 }),
                animate('300ms ease-in-out', style({ transform: 'translateX(0)', opacity: 1 }))
            ]),
            transition(':leave', [
                animate('300ms ease-in-out', style({ transform: 'translateX(100%)', opacity: 0 }))
            ])
        ])
    ]
})
export class ToastComponent {
    // ✅ Jarabesoft Standard: Dependency injection using inject()
    private readonly toastService = inject(ToastService);
    private readonly destroyRef = inject(DestroyRef);

    // ✅ Signals for reactive state
    protected readonly activeToasts = this.toastService.activeToasts;
    protected readonly hasActiveToasts = this.toastService.hasActiveToasts;

    // ✅ Jarabesoft Standard: PascalCase methods with descriptive names
    protected CloseToast(toastId: string): void {
        this.toastService.RemoveToast(toastId);
    }

    protected GetToastIcon(toastType: ToastType): string {
        const iconMapping = {
            success: 'bi-check-circle-fill',
            error: 'bi-x-circle-fill',
            warning: 'bi-exclamation-triangle-fill',
            info: 'bi-info-circle-fill'
        };
        return iconMapping[toastType] || 'bi-info-circle-fill';
    }

    protected GetToastCssClass(toastType: ToastType): string {
        const cssClassMapping = {
            success: 'toast-success',
            error: 'toast-error', 
            warning: 'toast-warning',
            info: 'toast-info'
        };
        return `toast-item ${cssClassMapping[toastType] || 'toast-info'}`;
    }

    // ✅ Boolean predicates with descriptive names
    protected ShouldShowTitle(toast: Toast): boolean {
        return !!toast.title && toast.title.trim().length > 0;
    }

    protected ShouldShowCloseButton(toast: Toast): boolean {
        return toast.isCloseable;
    }
}
```

**Toast Usage Examples**:
```typescript
// ✅ Success notification
this.toastService.ShowSuccess(
    'Login successful! Redirecting to dashboard...',
    'Welcome back!'
);

// ✅ Error notification
this.toastService.ShowError(
    'Invalid credentials provided',
    'Login Failed'
);

// ✅ Warning notification
this.toastService.ShowWarning(
    'Please fill in all required fields correctly',
    'Form Validation'
);

// ✅ Info notification
this.toastService.ShowInfo(
    'Your session will expire in 5 minutes',
    'Session Timeout'
);
```

**Toast Styling (SCSS)**:
```scss
// ✅ Jarabesoft Standard: kebab-case CSS classes
.toast-container {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 9999;
    max-width: 400px;
}

.toast-item {
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    border-left: 4px solid;
    transition: transform 0.2s ease;

    &.toast-success {
        border-left-color: #198754;
    }

    &.toast-error {
        border-left-color: #dc3545;
    }

    &.toast-warning {
        border-left-color: #ffc107;
    }

    &.toast-info {
        border-left-color: #0dcaf0;
    }
}
```

## 🔐 Authentication Components

### **LoginComponent**

**Purpose**: User authentication with credentials validation.

**Location**: `src/app/features/auth/login/login.component.ts`

**Key Features**:
- Reactive forms with validation
- Error handling with Signals
- Remember me functionality
- **🆕 Toast notifications integration**

**Jarabesoft Implementation**:
```typescript
export class LoginComponent {
    // ✅ Descriptive variable names
    private readonly formBuilder = inject(FormBuilder);
    private readonly authService = inject(AuthService);
    private readonly toastService = inject(ToastService); // 🆕 Toast integration
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    // ✅ Signal-based state management
    protected readonly errorMessage = signal<string>('');
    protected readonly isLoading = this.authService.isLoading;

    protected OnSubmit(): void {
        if (this.loginForm.valid) {
            this.authService.Login(credentials)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe({
                    next: (response) => {
                        if (response.success) {
                            // ✅ Success toast notification
                            this.toastService.ShowSuccess(
                                'Login successful! Redirecting to dashboard...',
                                'Welcome back!'
                            );
                            this.router.navigate(['/dashboard']);
                        } else {
                            // ✅ Error toast notification
                            this.toastService.ShowError(
                                response.message || 'Login error',
                                'Login Failed'
                            );
                        }
                    },
                    error: (error) => {
                        // ✅ Error toast notification
                        this.toastService.ShowError(
                            error.error?.message || 'Server connection error',
                            'Connection Error'
                        );
                    }
                });
        } else {
            // ✅ Warning toast for form validation
            this.toastService.ShowWarning(
                'Please fill in all required fields correctly',
                'Form Validation'
            );
        }
    }
}
```

### **RegisterComponent**

**Purpose**: User registration with advanced validation.

**Location**: `src/app/features/auth/register/register.component.ts`

**Key Features**:
- Password strength validation
- Terms acceptance
- Real-time validation feedback
- **🆕 Toast notifications for registration flow**

### **VerifyEmailComponent**

**Purpose**: Email verification with code input.

**Key Features**:
- Code input with special formatting
- Resend functionality
- Auto-populate user email
- **🆕 Toast notifications for verification status**

### **ForgotPasswordComponent**

**Purpose**: Password recovery initiation.

**Key Features**:
- Email validation
- Success state management
- Resend functionality
- **🆕 Toast notifications for recovery process**

### **ResetPasswordComponent**

**Purpose**: Password reset with token validation.

**Key Features**:
- Token extraction from URL
- Password strength validation
- Confirmation matching
- **🆕 Toast notifications for reset process**

## 📊 Dashboard Components

### **DashboardComponent**

**Purpose**: User dashboard with profile information and quick actions.

**Location**: `src/app/features/dashboard/dashboard.component.ts`

**Key Features**:
- User profile display
- Account statistics
- Quick action cards
- **🆕 Toast notification demos and examples**

**Jarabesoft Computed Values**:
```typescript
export class DashboardComponent {
    // ✅ Toast service integration
    private readonly toastService = inject(ToastService);

    // ✅ Demo methods for toast functionality
    protected TestToastNotifications(): void {
        this.toastService.ShowInfo('This is an informational message', 'Info');
        
        setTimeout(() => {
            this.toastService.ShowSuccess('Operation completed!', 'Success');
        }, 1000);
        
        setTimeout(() => {
            this.toastService.ShowWarning('Please review settings', 'Warning');
        }, 2000);
        
        setTimeout(() => {
            this.toastService.ShowError('Test error message', 'Error');
        }, 3000);
    }

    protected UpdateProfile(): void {
        this.toastService.ShowInfo('Updating your profile...', 'Profile Update');
        
        setTimeout(() => {
            this.toastService.ShowSuccess(
                'Your profile has been updated successfully',
                'Profile Updated'
            );
        }, 2000);
    }
}
```

## 🎨 Component Styling

### **CSS Class Naming (Jarabesoft kebab-case)**

```scss
// ✅ Correct component-specific classes
.auth-container { }
.auth-card { }
.form-control-custom { }
.alert-custom { }
.loading-spinner { }
.user-avatar-large { }
.stats-card { }
.action-card { }

// ✅ Toast-specific classes
.toast-container { }
.toast-item { }
.toast-success { }
.toast-error { }
.toast-warning { }
.toast-info { }
.toast-progress-bar { }

// ✅ State-based classes
.is-loading { }
.has-error { }
.is-valid { }
```

### **ID Naming (Jarabesoft PascalCase)**

```html
<!-- ✅ Correct HTML IDs -->
<input id="EmailInput" />
<input id="PasswordInput" />
<button id="SubmitButton" />
<div id="ErrorMessageContainer" />
<div id="ToastContainer" />
<form id="LoginForm" />
```

## 🔄 Component Communication

### **Toast Service Integration**

```typescript
// ✅ Service injection in any component
export class AnyComponent {
    private readonly toastService = inject(ToastService);

    protected HandleSuccess(message: string): void {
        this.toastService.ShowSuccess(message, 'Operation Successful');
    }

    protected HandleError(error: any): void {
        const errorMessage = error.error?.message || 'An error occurred';
        this.toastService.ShowError(errorMessage, 'Error');
    }
}
```

### **Parent → Child Communication**

```typescript
// Parent component
@Component({
    template: `
        <app-user-card 
            [userData]="currentUser()" 
            [isLoading]="isLoading()"
            [canEdit]="hasEditPermission()">
        </app-user-card>
    `
})
export class ParentComponent {
    protected readonly currentUser = signal<User | null>(null);
    protected readonly isLoading = signal<boolean>(false);
    protected readonly hasEditPermission = computed(() => ...);
}
```

### **Service-Based Communication**

```typescript
// ✅ Toast service for cross-component notifications
@Injectable({
    providedIn: 'root'
})
export class ToastService {
    private readonly toastList = signal<Toast[]>([]);
    
    public ShowSuccess(message: string, title?: string): string {
        return this.CreateToast({
            message,
            type: 'success',
            title
        });
    }
    
    public RemoveToast(toastId: string): void {
        this.toastList.update(toasts => 
            toasts.filter(toast => toast.id !== toastId)
        );
    }
}
```

## 📋 Component Checklist

### Jarabesoft Standards Compliance

- [ ] **Class name**: PascalCase
- [ ] **Method names**: PascalCase with action verbs
- [ ] **Variable names**: camelCase, descriptive
- [ ] **Boolean properties**: Proper prefixes (is, has, can)
- [ ] **Comments**: English language
- [ ] **Template**: Uses new Control Flow (@if, @else, @for)

### Angular Best Practices

- [ ] **Standalone**: Component is standalone
- [ ] **OnPush**: Change detection strategy
- [ ] **Signals**: Used for state management
- [ ] **inject()**: Used for dependency injection
- [ ] **takeUntilDestroyed()**: Used with DestroyRef
- [ ] **TypeScript**: Strict typing

### Toast Integration

- [ ] **Error handling**: Uses ToastService.ShowError()
- [ ] **Success feedback**: Uses ToastService.ShowSuccess()
- [ ] **User warnings**: Uses ToastService.ShowWarning()
- [ ] **Information**: Uses ToastService.ShowInfo()
- [ ] **Accessibility**: Proper ARIA labels and screen reader support

### Accessibility & Performance

- [ ] **ARIA labels**: Proper accessibility attributes
- [ ] **Semantic HTML**: Meaningful HTML structure
- [ ] **Performance**: Optimized for change detection
- [ ] **Memory**: No memory leaks
- [ ] **Animations**: Respect prefers-reduced-motion

---

**All components follow Jarabesoft Coding Standards v1.2.0 and Angular 19 best practices** ✅ 