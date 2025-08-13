
# 🚀 Auth Template - Full Stack Authentication System

A complete authentication system built with **NestJS** (Backend) and **Angular 19** (Frontend) following the **Jarabesoft coding standards** and best practices.

## 📋 Features

### 🔐 Authentication & Authorization
- **JWT-based authentication** with access and refresh tokens
- **Role-based access control** (SuperAdmin, Admin, Moderator, User)
- **Email verification** system
- **Password reset** with PIN functionality
- **Secure password hashing** with bcrypt

### 🎨 Frontend (Angular 19)
- **Angular 19** with latest features (signals, inject(), standalone components)
- **Bootstrap 5** for responsive UI design
- **Functional interceptors** for HTTP requests
- **Signal-based state management**
- **Role-based navigation** and permissions
- **Toast notifications** system
- **Loading states** management

### 🛠️ Backend (NestJS)
- **NestJS** with TypeScript
- **TypeORM** with MySQL database
- **Swagger API documentation**
- **Environment variables** configuration
- **Data validation** with class-validator
- **CORS configuration** for frontend integration
- **Database seeding** with sample data

## 🚀 Quick Start

### Prerequisites
- **Node.js** (v18 or higher)
- **MySQL** database
- **Git**

### 1️⃣ Clone the Repository
\`\`\`bash
git clone <your-repository-url>
cd angulartemplate
\`\`\`

### 2️⃣ Backend Setup

\`\`\`bash
cd nest

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env file with your database credentials
# DB_HOST=localhost
# DB_PORT=3306
# DB_USERNAME=root
# DB_PASSWORD=your_password
# ***REMOVED***

# Create database
# CREATE DATABASE template;

# Run database migrations and seeding
npm run seed

# Start the backend server
npm run dev
\`\`\`

The backend will be available at: **http://localhost:3000/api**  
API Documentation: **http://localhost:3000/api/docs**

### 3️⃣ Frontend Setup

Open a new terminal:

\`\`\`bash
cd angular

# Install dependencies
npm install

# Start the development server
npm start
\`\`\`

The frontend will be available at: **http://localhost:4200**

## 📱 Default User Accounts

The seeder creates the following test accounts:

| Role | Email | Password | Description |
|------|-------|----------|-------------|
| **SuperAdmin** | superadmin@authtemplate.com | SuperAdmin123! | Full system access |
| **Admin** | admin@authtemplate.com | Admin123! | Administrative access |
| **Moderator** | moderator@authtemplate.com | Moderator123! | Content moderation |
| **User** | john.doe@authtemplate.com | User123! | Standard user (verified) |
| **User** | jane.smith@authtemplate.com | User123! | Standard user (unverified) |

## 🏗️ Project Structure

\`\`\`
angulartemplate/
├── nest/                          # NestJS Backend
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/              # Authentication module
│   │   │   ├── users/             # User management
│   │   │   ├── roles/             # Role management
│   │   │   ├── roles-mapping/     # User-role relationships
│   │   │   └── user-access-tokens/ # JWT token management
│   │   ├── app.module.ts          # Main application module
│   │   └── main.ts               # Application entry point
│   ├── .env                      # Environment variables
│   └── package.json
│
└── angular/                       # Angular Frontend
    ├── src/
    │   ├── app/
    │   │   ├── core/              # Core services and guards
    │   │   │   ├── services/      # API, Auth, Role services
    │   │   │   ├── interceptors/  # HTTP interceptors
    │   │   │   ├── guards/        # Route guards
    │   │   │   └── models/        # TypeScript interfaces
    │   │   ├── features/          # Feature modules
    │   │   │   ├── auth/          # Authentication pages
    │   │   │   ├── dashboard/     # Dashboard page
    │   │   │   └── ...
    │   │   └── shared/            # Shared components
    │   ├── environments/          # Environment configurations
    │   └── styles.scss           # Global styles
    └── package.json
\`\`\`

## 🔧 Available Scripts

### Backend (nest/)
\`\`\`bash
npm run dev          # Start development server with hot reload
npm run build        # Build for production
npm run start:prod   # Start production server
npm run seed         # Run database seeder
npm run lint         # Run ESLint
npm run test         # Run unit tests
\`\`\`

### Frontend (angular/)
\`\`\`bash
npm start            # Start development server
npm run build        # Build for production
npm run build:prod   # Build for production (optimized)
npm run test         # Run unit tests
npm run lint         # Run ESLint
\`\`\`

## 🔌 API Endpoints

### Authentication
- \`POST /api/auth/login\` - User login
- \`POST /api/auth/register\` - User registration
- \`POST /api/auth/logout\` - User logout
- \`POST /api/auth/refresh\` - Refresh access token
- \`POST /api/auth/forgot-password\` - Request password reset
- \`POST /api/auth/reset-password\` - Reset password with PIN
- \`POST /api/auth/verify-email\` - Verify email address
- \`POST /api/auth/resend-verification\` - Resend verification code

### Users
- \`GET /api/users\` - Get user list (Admin+)
- \`GET /api/users/:id\` - Get user details
- \`PUT /api/users/:id\` - Update user
- \`DELETE /api/users/:id\` - Delete user (Admin+)

## 🛡️ Security Features

- **JWT tokens** with configurable expiration
- **Password hashing** with bcrypt (13 rounds)
- **CORS protection** configured for frontend
- **Request validation** with class-validator
- **SQL injection protection** through TypeORM
- **XSS protection** with Angular's built-in sanitization
- **Rate limiting** configuration ready

## 🎨 Frontend Architecture

### Angular 19 Features Used
- **Signals** for reactive state management
- **inject()** function for dependency injection
- **Functional guards** and interceptors
- **Standalone components** architecture
- **Control flow syntax** (@if, @for)

### Styling
- **Bootstrap 5** for responsive design
- **Bootstrap Icons** for iconography
- **SCSS** for advanced styling
- **Custom CSS variables** for theming

## 🔧 Configuration

### Environment Variables (Backend)

Create a \`.env\` file in the \`nest/\` directory:

\`\`\`env
# Database
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
***REMOVED***

# Application
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=1h
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ORIGINS=http://localhost:4200,http://localhost:3000
\`\`\`

### Environment Configuration (Frontend)

The frontend uses environment files in \`src/environments/\`:

- \`environment.ts\` - Development configuration
- \`environment.prod.ts\` - Production configuration

## 📊 Database Schema

### Core Tables
- **users** - User accounts and profiles
- **roles** - System roles (SuperAdmin, Admin, etc.)
- **roles_mapping** - User-role relationships
- **user_access_tokens** - JWT token management
- **password_reset_pins** - Password reset functionality

## 🚀 Deployment

### Backend Deployment
1. Build the application: \`npm run build\`
2. Set production environment variables
3. Run migrations: \`npm run seed\` (first time only)
4. Start the server: \`npm run start:prod\`

### Frontend Deployment
1. Build for production: \`npm run build:prod\`
2. Serve the \`dist/\` folder with a web server
3. Configure environment variables for production API URL

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: \`git checkout -b feature/new-feature\`
3. Follow the **Jarabesoft coding standards**
4. Commit changes: \`git commit -am 'Add new feature'\`
5. Push to the branch: \`git push origin feature/new-feature\`
6. Submit a pull request

## 📝 Coding Standards

This project follows the **Jarabesoft coding standards**:

- **PascalCase** for classes, components, and public methods
- **camelCase** for variables and private methods
- **English** comments and documentation
- **Signals** for reactive state management in Angular
- **Dependency injection** using \`inject()\` function
- **Functional** interceptors and guards
- **TypeScript strict mode** enabled
- **ESLint** and **Prettier** for code formatting

## 📚 Documentation

- **API Documentation**: Available at \`http://localhost:3000/api/docs\` when the backend is running
- **Code Documentation**: JSDoc comments throughout the codebase
- **Angular Documentation**: Component and service documentation in code

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Verify MySQL is running
   - Check database credentials in \`.env\`
   - Ensure database exists

2. **CORS Errors**
   - Verify CORS_ORIGINS in \`.env\`
   - Check frontend URL matches configuration

3. **JWT Token Issues**
   - Check JWT_SECRET is set in \`.env\`
   - Verify token expiration settings

4. **Port Already in Use**
   - Backend: Change PORT in \`.env\`
   - Frontend: Use \`ng serve --port 4201\`

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**Built with ❤️ following Jarabesoft standards**

For support or questions, please create an issue in the repository.


Hola, esto es una prueba
