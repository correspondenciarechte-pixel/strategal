# Development Guide

## 🚀 Getting Started

### Prerequisites

- **Node.js**: 18.x or higher
- **npm**: 9.x or higher  
- **Angular CLI**: 19.x
- **Git**: Latest version
- **VS Code**: Recommended editor

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd angular-auth-template

# Install dependencies
npm install

# Start development server
npm start
```

The application will be available at `http://localhost:4200`

## 🛠 Development Workflow

### **Jarabesoft Git Flow Implementation**

Following **Jarabesoft Standards v1.2.0** Git practices:

#### Branch Strategy
```bash
# Main branches
main          # Production code
develop       # Integration branch

# Feature branches (Jarabesoft Standard)
feature/BG-236    # Task-based naming
feature/AUTH-001  # Authentication features
feature/DASH-102  # Dashboard features

# Bugfix branches
bugfix/BG-456     # Bug corrections
hotfix/PROD-789   # Production hotfixes
```

#### Creating Features
```bash
# 1. Create feature branch from develop
git checkout develop
git pull origin develop
git checkout -b feature/AUTH-001

# 2. Develop following Jarabesoft standards
# - PascalCase functions
# - camelCase variables  
# - English throughout
# - 4-space indentation

# 3. Commit with clear messages (no emojis per Jarabesoft)
git add .
git commit -m "Implement user login validation with encrypted credentials"

# 4. Push and create Pull Request
git push origin feature/AUTH-001
```

#### Commit Standards
```bash
# ✅ Good commits (Jarabesoft compliant)
git commit -m "Add password strength validation to registration form"
git commit -m "Fix email verification token expiration handling"
git commit -m "Refactor authentication service to use Angular 19 Signals"

# ❌ Avoid (non-compliant)
git commit -m "fix stuff"
git commit -m "🚀 add login"
git commit -m "updates"
```

## 📝 Coding Guidelines

### **File Creation (Jarabesoft Standards)**

#### 1. Components
```bash
# Generate component following Angular conventions
ng generate component features/auth/profile --standalone

# Results in Jarabesoft-compliant structure:
# src/app/features/auth/profile/
# ├── ProfileComponent.ts      ✅ PascalCase
# ├── profile.component.html   ✅ Angular default
# ├── profile.component.scss   ✅ Angular default
# └── profile.component.spec.ts ✅ Angular default
```

#### 2. Services
```bash
# Generate service
ng generate service core/services/Notification

# Results in:
# src/app/core/services/
# ├── NotificationService.ts    ✅ PascalCase, descriptive
# └── notification.service.spec.ts
```

#### 3. Manual Files (Jarabesoft Standard)
```typescript
// ✅ Correct naming: PascalCase, descriptive
UserProfileValidator.ts
EmailNotificationService.ts
DatabaseConnectionManager.ts

// ❌ Incorrect naming: Abbreviated, unclear
UsrValidator.ts
EmailSrv.ts
DbConnMgr.ts
```

### **Function Implementation**

#### Following Jarabesoft PascalCase Standard
```typescript
export class UserService {
    // ✅ Correct: PascalCase, descriptive action names
    public CreateNewUser(userData: CreateUserRequest): Observable<User> {
        return this.apiService.Post<User>('users', userData);
    }
    
    public ValidateUserCredentials(email: string, password: string): boolean {
        return this.IsValidEmail(email) && this.IsValidPassword(password);
    }
    
    public GetUsersByRole(userRole: string): Observable<User[]> {
        return this.apiService.Get<User[]>(`users?role=${userRole}`);
    }
    
    // ✅ Private methods also PascalCase
    private IsValidEmail(emailAddress: string): boolean {
        const emailRegex = /\S+@\S+\.\S+/;
        return emailRegex.test(emailAddress);
    }
    
    private IsValidPassword(userPassword: string): boolean {
        return userPassword.length >= 8 && 
               /[A-Z]/.test(userPassword) && 
               /[0-9]/.test(userPassword);
    }
}
```

#### Variable Naming Standards
```typescript
export class AuthenticationService {
    // ✅ Correct: camelCase, descriptive names
    private readonly currentUserAccount = signal<User | null>(null);
    private readonly isUserAuthenticated = signal<boolean>(false);
    private readonly authenticationTokenExpiry = signal<number>(0);
    
    // ✅ Boolean prefixes: is, has, can, should
    private readonly isLoadingUserData = signal<boolean>(false);
    private readonly hasValidCredentials = computed(() => ...);
    private readonly canAccessAdminPanel = computed(() => ...);
    
    // ✅ Predicates for logic encapsulation (Jarabesoft Standard)
    private readonly hasContentPredicate = (itemList: any[]) => itemList.length > 0;
    private readonly isValidResponsePredicate = (response: any) => response.success && response.data;
}
```

### **Conditional Logic Encapsulation**

Following Jarabesoft principles for readable, maintainable code:

```typescript
// ✅ Before refactoring: Complex conditions
public RefreshUserInterface(): void {
    const hasAudioContent = this.audioFileList.length > 0;
    const hasVideoContent = this.videoFileList.length > 0;
    const hasDocumentContent = this.documentList.length > 0;
    
    const userConfiguration = this.GetUserConfiguration();
    
    if (hasAudioContent || hasVideoContent || hasDocumentContent) {
        this.ShowMediaDashboard();
    }
    
    if ((hasAudioContent || hasVideoContent || hasDocumentContent) && 
        userConfiguration.isMediaPlayerEnabled) {
        this.ShowMediaPlayerTab();
    }
}

// ✅ After Jarabesoft refactoring: Encapsulated logic
export class MediaService {
    // Predicates for reusable logic
    private readonly hasContentPredicate = (contentList: any[]) => contentList.length > 0;
    
    // Functors for complex expressions
    private readonly hasAnyMediaContent = () => {
        return this.hasContentPredicate(this.audioFileList) ||
               this.hasContentPredicate(this.videoFileList) ||
               this.hasContentPredicate(this.documentList);
    };
    
    public RefreshUserInterface(): void {
        const userConfiguration = this.GetUserConfiguration();
        
        if (this.hasAnyMediaContent()) {
            this.ShowMediaDashboard();
        }
        
        if (this.hasAnyMediaContent() && userConfiguration.isMediaPlayerEnabled) {
            this.ShowMediaPlayerTab();
        }
    }
}
```

## 🧪 Testing Strategy

### Unit Testing
```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Test Structure (Jarabesoft Compliant)
```typescript
describe('AuthService', () => {
    let authService: AuthService;
    
    beforeEach(() => {
        TestBed.configureTestingModule({});
        authService = TestBed.inject(AuthService);
    });
    
    // ✅ Test names: descriptive, English
    it('should authenticate user with valid credentials', () => {
        // Arrange
        const validCredentials = { email: 'test@test.com', password: 'ValidPass123!' };
        
        // Act
        authService.Login(validCredentials);
        
        // Assert
        expect(authService.isAuthenticated()).toBeTruthy();
    });
    
    it('should reject authentication with invalid credentials', () => {
        // Arrange
        const invalidCredentials = { email: 'invalid', password: '123' };
        
        // Act & Assert
        expect(() => authService.Login(invalidCredentials)).toThrow();
    });
});
```

## 🔧 Available Scripts

```bash
# Development
npm start                 # Start dev server
npm run build            # Build for production
npm run build:dev        # Build for development

# Testing
npm test                 # Run unit tests
npm run test:coverage    # Run tests with coverage
npm run e2e              # Run end-to-end tests

# Code Quality
npm run lint             # Run ESLint
npm run lint:fix         # Fix ESLint errors
npm run format           # Format code with Prettier

# Analysis
npm run analyze          # Bundle analyzer
npm run audit            # Security audit
```

## 🎯 Development Best Practices

### 1. **Component Development**

```typescript
// ✅ Jarabesoft Standard Implementation
@Component({
    selector: 'app-user-profile',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './user-profile.component.html',
    styleUrls: ['./user-profile.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserProfileComponent {
    // Dependency injection with inject()
    private readonly userService = inject(UserService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    
    // Signals for reactive state
    protected readonly currentUser = signal<User | null>(null);
    protected readonly isLoading = signal<boolean>(false);
    protected readonly hasUnsavedChanges = signal<boolean>(false);
    
    // Computed values
    protected readonly userDisplayName = computed(() => {
        const user = this.currentUser();
        return user ? `${user.firstName} ${user.lastName}` : 'Unknown User';
    });
    
    // Methods with PascalCase
    protected SaveUserProfile(): void {
        if (this.IsValidProfile()) {
            this.userService.UpdateProfile(this.currentUser())
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe({
                    next: () => this.HandleSaveSuccess(),
                    error: (error) => this.HandleSaveError(error)
                });
        }
    }
    
    private IsValidProfile(): boolean {
        const user = this.currentUser();
        return user && user.email && user.firstName && user.lastName;
    }
    
    private HandleSaveSuccess(): void {
        this.hasUnsavedChanges.set(false);
        this.router.navigate(['/dashboard']);
    }
    
    private HandleSaveError(error: any): void {
        console.error('Profile save error:', error);
        // Handle error appropriately
    }
}
```

### 2. **Service Development**

```typescript
// ✅ Service following Jarabesoft Standards
@Injectable({
    providedIn: 'root'
})
export class NotificationService {
    private readonly notificationList = signal<Notification[]>([]);
    private readonly unreadCount = computed(() => 
        this.notificationList().filter(notification => !notification.isRead).length
    );
    
    // Public methods: PascalCase, descriptive
    public AddNotification(notificationMessage: string, notificationType: string): void {
        const newNotification: Notification = {
            id: this.GenerateNotificationId(),
            message: notificationMessage,
            type: notificationType,
            timestamp: new Date(),
            isRead: false
        };
        
        this.notificationList.update(currentList => [...currentList, newNotification]);
    }
    
    public MarkNotificationAsRead(notificationId: string): void {
        this.notificationList.update(currentList =>
            currentList.map(notification =>
                notification.id === notificationId 
                    ? { ...notification, isRead: true }
                    : notification
            )
        );
    }
    
    public GetUnreadNotifications(): Notification[] {
        return this.notificationList().filter(notification => !notification.isRead);
    }
    
    // Private methods: PascalCase, descriptive
    private GenerateNotificationId(): string {
        return `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
}
```

### 3. **Template Development**

```html
<!-- ✅ Following Jarabesoft standards in templates -->
<div class="user-profile-container">
    <form [formGroup]="userProfileForm" (ngSubmit)="SaveUserProfile()">
        <!-- ✅ PascalCase for component methods -->
        <input 
            type="email" 
            id="EmailInput"
            class="form-control form-control-custom"
            [class.is-invalid]="IsFieldInvalid('email')"
            formControlName="email">
        
        <!-- ✅ New Angular 19 Control Flow -->
        @if (IsFieldInvalid('email')) {
            <div class="invalid-feedback">
                Please enter a valid email address
            </div>
        }
        
        <button 
            type="submit" 
            class="btn btn-primary-custom"
            [disabled]="isLoading() || !userProfileForm.valid">
            @if (isLoading()) {
                <span class="spinner-border spinner-border-sm me-2"></span>
                Saving...
            } @else {
                Save Profile
            }
        </button>
    </form>
</div>
```

## 🔍 Code Review Checklist

### Jarabesoft Standards Compliance

- [ ] **File names**: PascalCase, descriptive
- [ ] **Function names**: PascalCase, action verbs
- [ ] **Variable names**: camelCase, descriptive
- [ ] **Boolean variables**: Proper prefixes (is, has, can)
- [ ] **Language**: English throughout
- [ ] **Indentation**: 4 spaces consistent
- [ ] **Brace placement**: Correct scope vs callback rules
- [ ] **Conditional logic**: Encapsulated in predicates/functions
- [ ] **File distribution**: Proper separation of concerns

### Angular Best Practices

- [ ] **Signals**: Used for state management
- [ ] **inject()**: Used for dependency injection
- [ ] **takeUntilDestroyed()**: Used with DestroyRef
- [ ] **OnPush**: Change detection strategy
- [ ] **Standalone**: Components are standalone
- [ ] **New Control Flow**: @if, @else, @for used

### Security & Performance

- [ ] **Input validation**: Proper form validation
- [ ] **Error handling**: Appropriate error management
- [ ] **Memory leaks**: Subscriptions properly managed
- [ ] **Bundle size**: Lazy loading implemented

---

**Follow these guidelines to maintain code quality and Jarabesoft Standards compliance** ✅ 