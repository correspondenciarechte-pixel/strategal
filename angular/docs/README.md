# Angular Auth Template - Technical Documentation

## 📋 Overview

Professional Angular 19 authentication template built following **Jarabesoft Coding Standards v1.2.0**. Features modern architecture with Signals, functional programming, and best practices.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build

# Run tests
npm test
```

## 📂 Project Structure

```
src/
├── app/
│   ├── core/                 # Core functionality
│   │   ├── guards/          # Route guards (functional)
│   │   ├── interceptors/    # HTTP interceptors (functional)
│   │   ├── models/          # TypeScript interfaces
│   │   └── services/        # Business logic services
│   ├── features/            # Feature modules
│   │   ├── auth/           # Authentication flow
│   │   ├── dashboard/      # User dashboard
│   │   └── privacy-policy/ # Legal pages
│   ├── shared/             # Shared components
│   └── environments/       # Environment configs
└── docs/                   # Technical documentation
```

## 🛠 Tech Stack

- **Framework**: Angular 19
- **Language**: TypeScript 5.6
- **Styling**: Bootstrap 5.3.3 + SCSS
- **Icons**: Bootstrap Icons
- **State Management**: Angular Signals
- **HTTP Client**: Angular HttpClient
- **Testing**: Jasmine + Karma

## 🎯 Key Features

### ✅ Jarabesoft Standards Compliance
- **PascalCase** functions and methods
- **camelCase** variables and parameters
- **English** throughout codebase
- **4-space** indentation
- **Descriptive naming** conventions

### ✅ Modern Angular 19 Features
- **Signals** for reactive state management
- **inject()** dependency injection
- **Functional guards** and interceptors
- **New Control Flow** (@if, @else, @for)
- **Standalone components**
- **OnPush** change detection strategy

### ✅ Authentication Flow
- User login/logout
- Registration with validation
- Email verification
- Password recovery
- Forgot password flow
- JWT token management

### ✅ Security Features
- Route protection with guards
- Token-based authentication
- Automatic token refresh
- Secure HTTP interceptors
- Input validation

## 📖 Documentation Index

- [Architecture Guide](./architecture.md) - System design and patterns
- [Coding Standards](./coding-standards.md) - Jarabesoft compliance details
- [Development Guide](./development.md) - Setup and workflow
- [Component Guide](./components.md) - Component documentation
- [API Reference](./api-reference.md) - Service and model documentation
- [Testing Guide](./testing.md) - Testing strategies and examples
- [Deployment Guide](./deployment.md) - Production deployment
- [Contributing](./contributing.md) - Contribution guidelines

## 🔗 Useful Links

- [Angular Documentation](https://angular.dev/)
- [Jarabesoft Standards](https://github.com/ivansteezy/Coding-Standard-Jarabesoft)
- [Bootstrap Documentation](https://getbootstrap.com/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

**Maintained by**: Jarabesoft Development Team  
**Version**: 1.0.0  
**Last Updated**: January 2025 