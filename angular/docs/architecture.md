# Architecture Guide

## 🏗 System Architecture

This Angular application follows a **modular, feature-based architecture** with clear separation of concerns and adherence to **Jarabesoft Coding Standards v1.2.0**.

## 📐 Architectural Patterns

### 1. **Layered Architecture**

```
┌─────────────────────────────────────┐
│            Presentation Layer       │
│         (Components & Templates)    │
├─────────────────────────────────────┤
│             Service Layer           │
│       (Business Logic & State)      │
├─────────────────────────────────────┤
│             Data Layer              │
│        (HTTP Client & Models)       │
└─────────────────────────────────────┘
```

### 2. **Feature Module Structure**

Each feature follows consistent organization:

```
feature/
├── components/     # UI components
├── services/       # Feature-specific services
├── models/         # Feature-specific models
├── guards/         # Feature-specific guards
└── feature.routes.ts # Feature routing
```

## 🔧 Core Modules

### **Core Module** (`src/app/core/`)

**Purpose**: Singleton services, guards, and interceptors used application-wide.

**Components**:
- `AuthService` - Authentication state management
- `ApiService` - HTTP communication
- `LoadingService` - Global loading state
- `authGuard` - Route protection
- `authInterceptor` - Token management

**Jarabesoft Compliance**:
- ✅ Functions use PascalCase (`Login()`, `Logout()`)
- ✅ Variables use camelCase (`currentUser`, `isAuthenticated`)
- ✅ Descriptive naming (`GetCurrentUser()` vs `getCurrentUser()`)

### **Shared Module** (`src/app/shared/`)

**Purpose**: Reusable components, pipes, and utilities.

**Components**:
- `NavbarComponent` - Application navigation
- `LoadingSpinnerComponent` - Global loading indicator

### **Feature Modules** (`src/app/features/`)

**Purpose**: Encapsulated business functionality.

**Current Features**:
- **Auth**: Complete authentication flow
- **Dashboard**: User dashboard and profile
- **Privacy Policy**: Legal and compliance pages

## 🎯 Design Principles Applied

### 1. **Single Responsibility Principle (SRP)**

Each class/function has one reason to change:

```typescript
// ✅ Good: Single responsibility
export class AuthService {
    Login() { /* Only handles login */ }
    Logout() { /* Only handles logout */ }
}

export class ValidationService {
    ValidateEmail() { /* Only validates email */ }
    ValidatePassword() { /* Only validates password */ }
}
```

### 2. **Dependency Injection Pattern**

Using Angular 19's `inject()` function following Jarabesoft standards:

```typescript
export class LoginComponent {
    // Jarabesoft Standard: Descriptive naming + inject()
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
}
```

### 3. **Reactive Programming with Signals**

Modern state management following Jarabesoft encapsulation principles:

```typescript
export class AuthService {
    // Private signals for encapsulation
    private readonly _currentUser = signal<User | null>(null);
    private readonly _isAuthenticated = signal<boolean>(false);
    
    // Public readonly access
    public readonly currentUser = this._currentUser.asReadonly();
    public readonly isAuthenticated = this._isAuthenticated.asReadonly();
    
    // Computed values - Jarabesoft: Descriptive predicates
    public readonly userFullName = computed(() => {
        const user = this._currentUser();
        return user ? `${user.firstName} ${user.lastName}` : '';
    });
}
```

## 🔄 Data Flow

### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as LoginComponent
    participant AS as AuthService
    participant API as ApiService
    participant G as AuthGuard
    
    U->>C: Enter credentials
    C->>AS: Login(credentials)
    AS->>API: POST /auth/login
    API-->>AS: AuthResponse
    AS->>AS: SetAuthData()
    AS-->>C: Success response
    C->>G: Navigate to /dashboard
    G->>AS: Check isAuthenticated()
    AS-->>G: true
    G-->>U: Allow access
```

### State Management Flow

```mermaid
graph TD
    A[User Action] --> B[Component Method]
    B --> C[Service Method]
    C --> D[Signal Update]
    D --> E[Computed Recalculation]
    E --> F[Template Update]
    F --> G[UI Refresh]
```

## 🛡 Security Architecture

### 1. **Authentication Layer**

- JWT token storage in localStorage
- Automatic token refresh
- Secure logout with token cleanup

### 2. **Authorization Layer**

- Functional guards (`authGuard`, `guestGuard`)
- Route-level protection
- Role-based access (extensible)

### 3. **HTTP Security**

- Token injection via interceptors
- Automatic retry on 401 errors
- Request/response logging

## 📱 Component Architecture

### Component Hierarchy

```
AppComponent
├── NavbarComponent
├── RouterOutlet
│   ├── AuthModule
│   │   ├── LoginComponent
│   │   ├── RegisterComponent
│   │   ├── ForgotPasswordComponent
│   │   ├── ResetPasswordComponent
│   │   └── VerifyEmailComponent
│   ├── DashboardComponent
│   └── PrivacyPolicyComponent
└── LoadingSpinnerComponent
```

### Component Communication

1. **Parent → Child**: Property binding
2. **Child → Parent**: Event emitters
3. **Sibling Components**: Shared services with Signals
4. **Cross-Feature**: Core services (AuthService)

## 🔧 Jarabesoft Standards Implementation

### Function Naming
```typescript
// ✅ Correct: PascalCase, descriptive
public Login(credentials: LoginRequest): Observable<AuthResponse>
public GetCurrentUser(): User | null
public ValidateEmailFormat(email: string): boolean

// ❌ Incorrect: camelCase, abbreviated
public login(creds: any): any
public getUser(): any
public valEmail(e: string): boolean
```

### Variable Naming
```typescript
// ✅ Correct: camelCase, descriptive, boolean prefixes
private readonly currentUser = signal<User | null>(null);
private readonly isAuthenticated = signal<boolean>(false);
private readonly hasValidCredentials = computed(() => ...);

// ❌ Incorrect: PascalCase, abbreviated
private readonly CurrentUser = signal<User | null>(null);
private readonly auth = signal<boolean>(false);
private readonly valid = computed(() => ...);
```

### Conditional Logic Encapsulation
```typescript
// ✅ Jarabesoft Standard: Encapsulated predicates
private readonly IsValidAuthResponse = (response: any) => 
    response.success && response.data;

private readonly HasValidToken = () => 
    !!this.GetToken() && !this.IsTokenExpired();

// Usage
if (this.IsValidAuthResponse(response)) {
    this.SetAuthData(response.data);
}
```

## 📈 Performance Considerations

### 1. **OnPush Change Detection**
All components use `OnPush` strategy for optimal performance.

### 2. **Lazy Loading**
Features are loaded on-demand using Angular's lazy loading.

### 3. **Memory Management**
Automatic subscription cleanup using `takeUntilDestroyed(destroyRef)`.

### 4. **Bundle Optimization**
- Tree-shaking enabled
- Code splitting by feature
- Optimized builds for production

---

This architecture ensures maintainability, scalability, and full compliance with Jarabesoft Coding Standards v1.2.0. 