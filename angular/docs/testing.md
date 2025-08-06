# Testing Guide

## 🧪 Testing Overview

Comprehensive testing strategy following **Jarabesoft Coding Standards v1.2.0** with Angular 19 best practices.

## 🎯 Testing Pyramid

```
        E2E Tests (Few)
      ─────────────────
    Integration Tests (Some)
  ─────────────────────────────
Unit Tests (Many - Jarabesoft Standard)
```

## 🔧 Setup and Configuration

### **Prerequisites**
```bash
# Testing framework already configured
npm test          # Unit tests with Karma/Jasmine
npm run e2e       # End-to-end tests (when configured)
npm run test:coverage  # Coverage reports
```

### **Test File Naming (Jarabesoft Standard)**
```
✅ Correct:
AuthService.spec.ts           # PascalCase
LoginComponent.spec.ts        # PascalCase  
ValidationHelper.spec.ts      # PascalCase

❌ Incorrect:
auth-service.spec.ts
loginComp.spec.ts
validation.spec.ts
```

## 📝 Unit Testing

### **Service Testing Example**

```typescript
// ✅ AuthService.spec.ts - Following Jarabesoft Standards
describe('AuthService', () => {
    let authService: AuthService;
    let apiServiceSpy: jasmine.SpyObj<ApiService>;
    let routerSpy: jasmine.SpyObj<Router>;

    beforeEach(() => {
        // ✅ Descriptive variable names
        const apiServiceSpyObject = jasmine.createSpyObj('ApiService', ['Post', 'Get']);
        const routerSpyObject = jasmine.createSpyObj('Router', ['navigate']);

        TestBed.configureTestingModule({
            providers: [
                AuthService,
                { provide: ApiService, useValue: apiServiceSpyObject },
                { provide: Router, useValue: routerSpyObject }
            ]
        });

        authService = TestBed.inject(AuthService);
        apiServiceSpy = TestBed.inject(ApiService) as jasmine.SpyObj<ApiService>;
        routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    });

    // ✅ Descriptive test names in English
    describe('Login functionality', () => {
        it('should authenticate user with valid credentials', () => {
            // Arrange
            const validCredentials: LoginRequest = {
                email: 'test@example.com',
                password: 'ValidPassword123!'
            };
            const mockResponse: ApiResponse<AuthResponse> = {
                success: true,
                data: {
                    user: { id: '1', email: 'test@example.com', firstName: 'Test', lastName: 'User' },
                    token: 'mock-token',
                    refreshToken: 'refresh-token',
                    expiresIn: 3600
                },
                message: 'Login successful',
                timestamp: new Date().toISOString()
            };

            apiServiceSpy.Post.and.returnValue(of(mockResponse));

            // Act
            authService.Login(validCredentials).subscribe();

            // Assert
            expect(authService.isAuthenticated()).toBeTruthy();
            expect(authService.currentUser()).toEqual(mockResponse.data.user);
        });

        it('should handle login failure with invalid credentials', () => {
            // Arrange
            const invalidCredentials: LoginRequest = {
                email: 'invalid@example.com',
                password: 'wrongpassword'
            };
            const errorResponse = { success: false, message: 'Invalid credentials' };

            apiServiceSpy.Post.and.returnValue(of(errorResponse));

            // Act
            authService.Login(invalidCredentials).subscribe();

            // Assert
            expect(authService.isAuthenticated()).toBeFalsy();
            expect(authService.currentUser()).toBeNull();
        });
    });

    describe('Signal state management', () => {
        it('should update authentication signals correctly', () => {
            // Arrange
            const mockUser: User = {
                id: '1',
                email: 'test@example.com',
                firstName: 'Test',
                lastName: 'User',
                role: 'user',
                isEmailVerified: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            // Act
            authService['SetAuthData']({
                user: mockUser,
                token: 'test-token',
                refreshToken: 'refresh-token',
                expiresIn: 3600
            });

            // Assert
            expect(authService.currentUser()).toEqual(mockUser);
            expect(authService.isAuthenticated()).toBeTruthy();
            expect(authService.userFullName()).toBe('Test User');
        });
    });
});
```

### **Component Testing Example**

```typescript
// ✅ LoginComponent.spec.ts - Jarabesoft Standards
describe('LoginComponent', () => {
    let component: LoginComponent;
    let fixture: ComponentFixture<LoginComponent>;
    let authServiceSpy: jasmine.SpyObj<AuthService>;

    beforeEach(async () => {
        const authServiceSpyObject = jasmine.createSpyObj('AuthService', ['Login']);

        await TestBed.configureTestingModule({
            imports: [LoginComponent, ReactiveFormsModule],
            providers: [
                { provide: AuthService, useValue: authServiceSpyObject }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(LoginComponent);
        component = fixture.componentInstance;
        authServiceSpy = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    });

    // ✅ PascalCase method testing
    describe('OnSubmit method', () => {
        it('should call AuthService Login with valid form data', () => {
            // Arrange
            component.loginForm.patchValue({
                email: 'test@example.com',
                password: 'ValidPassword123!'
            });
            
            authServiceSpy.Login.and.returnValue(of({
                success: true,
                data: mockAuthResponse,
                message: 'Login successful',
                timestamp: new Date().toISOString()
            }));

            // Act
            component.OnSubmit();

            // Assert
            expect(authServiceSpy.Login).toHaveBeenCalledWith({
                email: 'test@example.com',
                password: 'ValidPassword123!'
            });
        });

        it('should set error message on login failure', () => {
            // Arrange
            component.loginForm.patchValue({
                email: 'test@example.com',
                password: 'wrongpassword'
            });
            
            authServiceSpy.Login.and.returnValue(of({
                success: false,
                message: 'Invalid credentials',
                timestamp: new Date().toISOString()
            }));

            // Act
            component.OnSubmit();

            // Assert
            expect(component.errorMessage()).toBe('Invalid credentials');
        });
    });

    // ✅ Validation method testing
    describe('IsFieldInvalid method', () => {
        it('should return true for invalid touched field', () => {
            // Arrange
            const emailControl = component.loginForm.get('email');
            emailControl?.setValue('invalid-email');
            emailControl?.markAsTouched();

            // Act
            const isInvalid = component.IsFieldInvalid('email');

            // Assert
            expect(isInvalid).toBeTruthy();
        });

        it('should return false for valid field', () => {
            // Arrange
            const emailControl = component.loginForm.get('email');
            emailControl?.setValue('valid@example.com');
            emailControl?.markAsTouched();

            // Act
            const isInvalid = component.IsFieldInvalid('email');

            // Assert
            expect(isInvalid).toBeFalsy();
        });
    });
});
```

## 🔄 Testing Signals and Computed Values

```typescript
// ✅ Testing Angular 19 Signals following Jarabesoft Standards
describe('Signal-based state management', () => {
    it('should compute user full name correctly', () => {
        // Arrange
        const mockUser: User = {
            firstName: 'John',
            lastName: 'Doe',
            // ... other properties
        };

        // Act
        component['_currentUser'].set(mockUser);

        // Assert
        expect(component.userFullName()).toBe('John Doe');
    });

    it('should handle null user in computed signal', () => {
        // Arrange & Act
        component['_currentUser'].set(null);

        // Assert
        expect(component.userFullName()).toBe('');
    });

    it('should update computed values when signals change', () => {
        // Arrange
        const initialUser: User = { firstName: 'John', lastName: 'Doe' };
        const updatedUser: User = { firstName: 'Jane', lastName: 'Smith' };

        // Act
        component['_currentUser'].set(initialUser);
        expect(component.userFullName()).toBe('John Doe');

        component['_currentUser'].set(updatedUser);

        // Assert
        expect(component.userFullName()).toBe('Jane Smith');
    });
});
```

## 🛡 Testing Guards and Interceptors

### **Functional Guard Testing**

```typescript
// ✅ Testing functional guards - Jarabesoft Standards
describe('authGuard', () => {
    let authServiceSpy: jasmine.SpyObj<AuthService>;
    let routerSpy: jasmine.SpyObj<Router>;

    beforeEach(() => {
        authServiceSpy = jasmine.createSpyObj('AuthService', [], {
            isAuthenticated: signal(false)
        });
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        TestBed.configureTestingModule({
            providers: [
                { provide: AuthService, useValue: authServiceSpy },
                { provide: Router, useValue: routerSpy }
            ]
        });
    });

    it('should allow access for authenticated user', () => {
        // Arrange
        authServiceSpy.isAuthenticated = signal(true);

        // Act
        const result = TestBed.runInInjectionContext(() => authGuard());

        // Assert
        expect(result).toBeTruthy();
        expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('should redirect unauthenticated user to login', () => {
        // Arrange
        authServiceSpy.isAuthenticated = signal(false);

        // Act
        const result = TestBed.runInInjectionContext(() => authGuard());

        // Assert
        expect(result).toBeFalsy();
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/auth/login']);
    });
});
```

### **Functional Interceptor Testing**

```typescript
// ✅ Testing functional interceptors
describe('authInterceptor', () => {
    let authServiceSpy: jasmine.SpyObj<AuthService>;
    let httpController: HttpTestingController;

    beforeEach(() => {
        authServiceSpy = jasmine.createSpyObj('AuthService', ['GetToken']);

        TestBed.configureTestingModule({
            imports: [HttpClientTestingModule],
            providers: [
                { provide: AuthService, useValue: authServiceSpy },
                {
                    provide: HTTP_INTERCEPTORS,
                    useValue: authInterceptor,
                    multi: true
                }
            ]
        });

        httpController = TestBed.inject(HttpTestingController);
    });

    it('should add Authorization header when token exists', () => {
        // Arrange
        const mockToken = 'mock-jwt-token';
        authServiceSpy.GetToken.and.returnValue(mockToken);

        // Act
        TestBed.runInInjectionContext(() => {
            const httpClient = TestBed.inject(HttpClient);
            httpClient.get('/test').subscribe();
        });

        // Assert
        const httpRequest = httpController.expectOne('/test');
        expect(httpRequest.request.headers.get('Authorization')).toBe(`Bearer ${mockToken}`);
    });
});
```

## 📊 Test Coverage

### **Coverage Configuration**

```typescript
// ✅ karma.conf.js - Coverage setup
module.exports = function (config) {
    config.set({
        coverageReporter: {
            type: 'html',
            dir: 'coverage/',
            subdir: 'report',
            check: {
                global: {
                    statements: 80,
                    branches: 80,
                    functions: 80,
                    lines: 80
                }
            }
        }
    });
};
```

### **Coverage Commands**

```bash
# Generate coverage report
npm run test:coverage

# View coverage report
open coverage/report/index.html

# Coverage with specific threshold
npm run test:coverage -- --code-coverage --watch=false
```

## 🎯 Testing Best Practices

### **Jarabesoft Testing Standards**

1. **Test Names**: Descriptive, English, no abbreviations
2. **Variable Names**: camelCase, descriptive
3. **Test Structure**: Arrange-Act-Assert pattern
4. **Mock Names**: Descriptive with "Mock" or "Spy" suffix

```typescript
// ✅ Good test structure
describe('UserRegistrationService', () => {
    describe('ValidatePasswordStrength method', () => {
        it('should return true for password with all required criteria', () => {
            // Arrange
            const strongPassword = 'SecurePass123!';
            
            // Act
            const validationResult = service.ValidatePasswordStrength(strongPassword);
            
            // Assert
            expect(validationResult.isValid).toBeTruthy();
            expect(validationResult.message).toBe('');
        });
    });
});
```

### **Test Organization**

```typescript
// ✅ Proper test organization following Jarabesoft Standards
describe('ComponentName', () => {
    // Setup
    beforeEach(() => { /* initialization */ });
    
    // Grouped tests by functionality
    describe('Authentication methods', () => {
        describe('Login method', () => {
            it('should handle valid credentials successfully', () => {});
            it('should reject invalid credentials appropriately', () => {});
        });
        
        describe('Logout method', () => {
            it('should clear user session data completely', () => {});
            it('should redirect to login page after logout', () => {});
        });
    });
    
    describe('Form validation methods', () => {
        describe('IsFieldInvalid method', () => {
            it('should validate email format correctly', () => {});
            it('should validate password strength requirements', () => {});
        });
    });
});
```

## 🚀 E2E Testing

### **Cypress Configuration** (Future Enhancement)

```typescript
// ✅ cypress/e2e/auth-flow.cy.ts
describe('Authentication Flow', () => {
    beforeEach(() => {
        cy.visit('/auth/login');
    });

    it('should complete full login flow successfully', () => {
        // ✅ Descriptive test steps
        cy.GetElementById('EmailInput').type('test@example.com');
        cy.GetElementById('PasswordInput').type('ValidPassword123!');
        cy.GetElementById('SubmitButton').click();
        
        cy.url().should('include', '/dashboard');
        cy.contains('Welcome').should('be.visible');
    });

    it('should display error for invalid credentials', () => {
        cy.GetElementById('EmailInput').type('invalid@example.com');
        cy.GetElementById('PasswordInput').type('wrongpassword');
        cy.GetElementById('SubmitButton').click();
        
        cy.GetElementById('ErrorMessageContainer')
            .should('contain', 'Invalid credentials');
    });
});
```

## 📈 Continuous Testing

### **Pre-commit Testing**
```bash
# ✅ package.json scripts
{
    "scripts": {
        "test:ci": "ng test --watch=false --browsers=ChromeHeadless",
        "test:coverage": "ng test --code-coverage --watch=false",
        "test:unit": "ng test --include='**/*.spec.ts'",
        "lint": "ng lint",
        "test:all": "npm run lint && npm run test:ci"
    }
}
```

---

**All testing follows Jarabesoft Coding Standards v1.2.0 and Angular 19 best practices** ✅ 