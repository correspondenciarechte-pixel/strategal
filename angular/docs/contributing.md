# Contributing Guide

## 🤝 Contributing to Angular Auth Template

Welcome! This guide explains how to contribute to this project following **Jarabesoft Coding Standards v1.2.0**.

## 📋 Prerequisites

Before contributing, ensure you have:

- **Node.js**: 18.x or higher
- **npm**: 9.x or higher
- **Angular CLI**: 19.x
- **Git**: Latest version
- **Code Editor**: VS Code recommended

## 🛠 Development Setup

### **1. Fork and Clone**

```bash
# Fork the repository on GitHub, then clone your fork
git clone https://github.com/your-username/angular-auth-template.git
cd angular-auth-template

# Add upstream remote
git remote add upstream https://github.com/original-repo/angular-auth-template.git
```

### **2. Install Dependencies**

```bash
# Install project dependencies
npm install

# Verify installation
npm run test
npm run lint
```

### **3. Create Development Branch**

```bash
# ✅ Jarabesoft Standard: Descriptive branch names
git checkout -b feature/AUTH-123-implement-two-factor-authentication
git checkout -b bugfix/DASH-456-fix-user-profile-validation
git checkout -b enhancement/UI-789-improve-loading-indicators
```

## 📝 Coding Standards Compliance

### **File Naming (Jarabesoft Standards)**

```bash
# ✅ Correct file naming - PascalCase
UserProfileComponent.ts
EmailValidationService.ts
AuthenticationGuard.ts
NavigationHelper.ts

# ❌ Incorrect file naming
userProfile.component.ts
emailValidation.service.ts
auth-guard.ts
nav-helper.ts
```

### **Function Naming (PascalCase)**

```typescript
// ✅ Correct function naming - Jarabesoft Standard
export class UserService {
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
}

// ❌ Incorrect function naming
export class UserService {
    public createNewUser(userData: any): any {
        return this.api.post('users', userData);
    }
    
    public validateCreds(email: string, pass: string): boolean {
        return this.valEmail(email) && this.valPass(pass);
    }
}
```

### **Variable Naming (camelCase)**

```typescript
// ✅ Correct variable naming - Jarabesoft Standard
export class AuthenticationService {
    private readonly currentUserAccount = signal<User | null>(null);
    private readonly isUserAuthenticated = signal<boolean>(false);
    private readonly authenticationTokenExpiry = signal<number>(0);
    
    // ✅ Boolean prefixes: is, has, can, should
    private readonly isLoadingUserData = signal<boolean>(false);
    private readonly hasValidCredentials = computed(() => ...);
    private readonly canAccessAdminPanel = computed(() => ...);
    
    // ✅ Predicates for logic encapsulation
    private readonly hasContentPredicate = (itemList: any[]) => itemList.length > 0;
    private readonly isValidResponsePredicate = (response: any) => response.success && response.data;
}

// ❌ Incorrect variable naming
export class AuthService {
    private readonly CurrentUser = signal<User | null>(null);
    private readonly auth = signal<boolean>(false);
    private readonly tokenExp = signal<number>(0);
    private readonly loading = signal<boolean>(false);
}
```

### **Language Requirements (English)**

```typescript
// ✅ All code in English - Jarabesoft Standard
export class EmailVerificationService {
    // English comments
    // Sends verification email to user's registered address
    public SendVerificationEmail(userEmailAddress: string): Observable<ApiResponse<any>> {
        const emailVerificationRequest = {
            emailAddress: userEmailAddress,
            verificationType: 'account-activation'
        };
        
        return this.apiService.Post('auth/send-verification', emailVerificationRequest)
            .pipe(
                tap(response => {
                    if (response.success) {
                        this.LogSuccessfulEmailSend(userEmailAddress);
                    }
                }),
                catchError(error => {
                    this.LogEmailSendError(error);
                    throw error;
                })
            );
    }
    
    private LogSuccessfulEmailSend(emailAddress: string): void {
        console.log(`Verification email sent successfully to: ${emailAddress}`);
    }
    
    private LogEmailSendError(error: any): void {
        console.error('Email verification send error:', error);
    }
}

// ❌ Mixed languages (Spanish/English)
export class EmailVerificationService {
    // Envía email de verificación al usuario
    public enviarEmailVerificacion(correoUsuario: string): Observable<any> {
        const solicitud = {
            email: correoUsuario,
            tipo: 'activacion-cuenta'
        };
        
        return this.apiService.post('auth/enviar-verificacion', solicitud);
    }
}
```

### **Indentation and Formatting (4 Spaces)**

```typescript
// ✅ Correct 4-space indentation - Jarabesoft Standard
export class LoginComponent {
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

    protected OnSubmit(): void {
        if (this.loginForm.valid) {
            this.errorMessage.set('');
            
            const credentials: LoginRequest = {
                email: this.loginForm.value.email,
                password: this.loginForm.value.password
            };

            this.authService.Login(credentials)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe({
                    next: (response) => {
                        if (response.success) {
                            this.router.navigate(['/dashboard']);
                        } else {
                            this.errorMessage.set(response.message);
                        }
                    },
                    error: (error) => {
                        this.HandleLoginError(error);
                    }
                });
        } else {
            this.MarkAllFieldsAsTouched();
        }
    }
}

// ❌ Inconsistent indentation
export class LoginComponent {
  private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

  protected onSubmit(): void {
      if (this.loginForm.valid) {
          const creds = {
            email: this.loginForm.value.email,
              password: this.loginForm.value.password
          };
      }
  }
}
```

### **Conditional Logic Encapsulation**

```typescript
// ✅ Jarabesoft Standard: Encapsulated conditional logic
export class MediaContentService {
    // Predicates for reusable logic
    private readonly hasContentPredicate = (contentList: any[]) => contentList.length > 0;
    
    // Functors for complex expressions
    private readonly hasAnyMediaContent = () => {
        return this.hasContentPredicate(this.audioFileList) ||
               this.hasContentPredicate(this.videoFileList) ||
               this.hasContentPredicate(this.documentFileList);
    };
    
    private readonly isMediaPlayerAvailable = () => {
        const userConfiguration = this.GetUserConfiguration();
        return userConfiguration.isMediaPlayerEnabled && 
               userConfiguration.hasValidLicense;
    };
    
    public RefreshUserInterface(): void {
        if (this.hasAnyMediaContent()) {
            this.ShowMediaDashboard();
        }
        
        if (this.hasAnyMediaContent() && this.isMediaPlayerAvailable()) {
            this.ShowMediaPlayerInterface();
        }
    }
}

// ❌ Complex inline conditions
export class MediaService {
    public refreshUI(): void {
        if (this.audioList.length > 0 || this.videoList.length > 0 || this.docList.length > 0) {
            this.showDashboard();
        }
        
        if ((this.audioList.length > 0 || this.videoList.length > 0 || this.docList.length > 0) && 
            this.config.mediaEnabled && this.config.license) {
            this.showPlayer();
        }
    }
}
```

## 🔄 Contribution Workflow

### **1. Code Development**

```bash
# ✅ Start development with updated codebase
git checkout develop
git pull upstream develop
git checkout -b feature/YOUR-FEATURE-NAME

# Make your changes following Jarabesoft standards
# - PascalCase functions
# - camelCase variables
# - English throughout
# - 4-space indentation
# - Descriptive naming

# Test your changes
npm run test
npm run lint
npm run build
```

### **2. Commit Standards**

```bash
# ✅ Good commit messages - Jarabesoft compliant
git commit -m "Add user profile validation with email verification"
git commit -m "Fix authentication token refresh mechanism"
git commit -m "Implement password strength requirements for registration"
git commit -m "Refactor user service to use Angular 19 Signals"

# ❌ Poor commit messages (avoid these)
git commit -m "fix stuff"
git commit -m "update"
git commit -m "🚀 new feature"
git commit -m "cambios en auth"
```

### **3. Testing Requirements**

```typescript
// ✅ Required tests for new features following Jarabesoft Standards
describe('UserRegistrationService', () => {
    describe('ValidatePasswordStrength method', () => {
        it('should return true for password meeting all security requirements', () => {
            // Arrange
            const strongPassword = 'SecurePassword123!';
            
            // Act
            const validationResult = service.ValidatePasswordStrength(strongPassword);
            
            // Assert
            expect(validationResult.isValid).toBeTruthy();
            expect(validationResult.message).toBe('');
        });
        
        it('should return false for password lacking uppercase characters', () => {
            // Arrange
            const weakPassword = 'weakpassword123!';
            
            // Act
            const validationResult = service.ValidatePasswordStrength(weakPassword);
            
            // Assert
            expect(validationResult.isValid).toBeFalsy();
            expect(validationResult.message).toContain('uppercase');
        });
    });
});
```

### **4. Pull Request Process**

```bash
# Push your feature branch
git push origin feature/YOUR-FEATURE-NAME

# Create Pull Request with:
# - Descriptive title following Jarabesoft standards
# - Detailed description of changes
# - Link to related issues
# - Screenshots if UI changes
# - Test coverage information
```

## 📝 Pull Request Template

```markdown
## 📋 Description

Brief description of changes following Jarabesoft Standards v1.2.0.

## 🎯 Type of Change

- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature (non-breaking change that adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update

## ✅ Jarabesoft Standards Compliance

- [ ] Functions use PascalCase naming (`CreateUser`, `ValidateEmail`)
- [ ] Variables use camelCase naming (`currentUser`, `isAuthenticated`)
- [ ] All code and comments in English
- [ ] 4-space indentation used consistently
- [ ] Conditional logic properly encapsulated in predicates/functions
- [ ] File names use PascalCase (`UserService.ts`, `LoginComponent.ts`)

## 🧪 Testing

- [ ] Unit tests added/updated and passing
- [ ] Integration tests added/updated (if applicable)
- [ ] Test coverage maintained above 80%
- [ ] Manual testing completed

## 📚 Documentation

- [ ] Code comments added/updated in English
- [ ] README updated (if applicable)
- [ ] API documentation updated (if applicable)

## 🔍 Code Review Checklist

- [ ] Code follows Angular 19 best practices
- [ ] Signals used for state management
- [ ] `inject()` function used for dependency injection
- [ ] `takeUntilDestroyed()` used with DestroyRef
- [ ] New Control Flow syntax used (@if, @else, @for)
- [ ] OnPush change detection strategy applied
- [ ] No console.log statements in production code
- [ ] Error handling implemented appropriately

## 📱 Screenshots (if applicable)

Add screenshots of UI changes here.

## 🔗 Related Issues

Closes #123
Related to #456
```

## 🚫 Common Mistakes to Avoid

### **Naming Violations**

```typescript
// ❌ Common naming mistakes
export class userService {  // Should be: UserService
    login() { }  // Should be: Login()
    getUsr() { }  // Should be: GetCurrentUser()
    
    private usr = signal<any>(null);  // Should be: currentUser = signal<User | null>(null)
    private auth = signal<boolean>(false);  // Should be: isAuthenticated = signal<boolean>(false)
}

// ❌ Spanish/mixed language
export class UsuarioService {
    iniciarSesion() { }  // Should be: Login()
    private usuarioActual = signal<any>(null);  // Should be: currentUser = signal<User | null>(null)
}

// ❌ Inconsistent indentation
export class AuthService {
  private readonly api = inject(ApiService);  // 2 spaces
    private readonly router = inject(Router);  // 4 spaces - inconsistent
      private readonly user = signal<User | null>(null);  // 6 spaces
}
```

### **Logic Structure Violations**

```typescript
// ❌ Complex inline conditions (violates Jarabesoft standards)
if (user.role === 'admin' && user.permissions.includes('write') && 
    user.isActive && !user.isLocked && user.lastLogin > thirtyDaysAgo) {
    // Allow admin actions
}

// ✅ Jarabesoft Standard: Encapsulated logic
private readonly canPerformAdminActions = (user: User) => {
    return this.isAdminUser(user) && 
           this.hasWritePermissions(user) && 
           this.isActiveUser(user) && 
           this.hasRecentActivity(user);
};

if (this.canPerformAdminActions(user)) {
    // Allow admin actions
}
```

## 🎯 Code Review Process

### **Reviewers Check For:**

1. **Jarabesoft Standards Compliance**
   - PascalCase functions and file names
   - camelCase variables with descriptive names
   - English language throughout
   - 4-space indentation
   - Conditional logic encapsulation

2. **Angular 19 Best Practices**
   - Signals for state management
   - `inject()` for dependency injection
   - New Control Flow syntax
   - OnPush change detection
   - Standalone components

3. **Code Quality**
   - Test coverage above 80%
   - No console.log in production
   - Proper error handling
   - Memory leak prevention

### **Review Response Guidelines**

```markdown
# ✅ Good review responses
"Updated function names to PascalCase as per Jarabesoft standards"
"Added proper error handling and English comments"
"Refactored conditional logic into descriptive predicates"
"Added unit tests with 95% coverage"

# ❌ Poor review responses
"fixed"
"done"
"ok"
```

## 🏆 Recognition

Contributors who consistently follow Jarabesoft Standards v1.2.0 will be recognized in:

- Project README contributors section
- Release notes acknowledgments
- Code quality hall of fame

## 📞 Getting Help

### **Questions About Standards**

- Create issue with label `question:jarabesoft-standards`
- Reference specific Jarabesoft standard section
- Provide code example

### **Technical Help**

- Create issue with label `help-wanted`
- Provide clear problem description
- Include environment details

### **Contact**

- **Project Maintainers**: [List maintainer contacts]
- **Jarabesoft Standards**: [Link to official standards]
- **Discord/Slack**: [Community chat links]

---

**Thank you for contributing and maintaining Jarabesoft Coding Standards v1.2.0!** ✅ 