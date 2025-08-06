# 🔐 Angular Auth Template

Una plantilla completa de autenticación construida con **Angular 20** y **Bootstrap 5**, lista para conectar con **NestJS**.

## ✨ Características

### 🔒 Sistema de Autenticación Completo
- **Login** con validación de formularios
- **Registro** de usuarios con confirmación de email
- **Recuperación de contraseña** con códigos de verificación
- **Verificación de email** con códigos de 6 dígitos
- **Gestión de tokens** JWT con refresh tokens
- **Guards** para proteger rutas
- **Interceptors** para manejo automático de tokens

### 🎨 Interfaz de Usuario Moderna
- **Bootstrap 5** con diseño responsive
- **Componentes standalone** de Angular
- **Estilos personalizados** con gradientes
- **Animaciones** y transiciones suaves
- **Iconos Bootstrap** integrados
- **Diseño mobile-first**

### 🏗️ Arquitectura Robusta
- **Servicios centralizados** para API
- **Modelos TypeScript** bien definidos
- **Manejo de errores** consistente
- **Lazy loading** de módulos
- **Configuración de entornos**
- **Interceptores HTTP**

### 📱 Componentes Incluidos
- **Navbar** responsive con menú de usuario
- **Footer** informativo
- **Dashboard** con estadísticas
- **Política de Privacidad** completa
- **Página 404** personalizada
- **Formularios reactivos** con validación

## 🚀 Inicio Rápido

### Prerrequisitos
- Node.js 18+ 
- npm o yarn
- Angular CLI 20+

### Instalación

1. **Clona el repositorio**
   ```bash
   git clone <repository-url>
   cd angular-auth-template
   ```

2. **Instala las dependencias**
   ```bash
   npm install
   ```

3. **Configura las variables de entorno**
   ```bash
   # Edita src/environments/environment.ts
   export const environment = {
     production: false,
     apiUrl: 'http://localhost:3000/api', // Tu URL de NestJS
     appName: 'Tu App',
     version: '1.0.0'
   };
   ```

4. **Inicia el servidor de desarrollo**
   ```bash
   npm start
   ```

5. **Abre tu navegador**
   ```
   http://localhost:4200
   ```

## 🛠️ Configuración de API

### Configuración Central
Todas las configuraciones de API están centralizadas en:
- `src/environments/environment.ts` - Desarrollo
- `src/environments/environment.prod.ts` - Producción
- `src/app/core/services/api.service.ts` - Servicio base

### Endpoints Esperados (NestJS)
```typescript
// Autenticación
POST /api/auth/login
POST /api/auth/register
POST /api/auth/logout
POST /api/auth/refresh

// Recuperación de contraseña
POST /api/auth/forgot-password
POST /api/auth/reset-password

// Verificación de email
POST /api/auth/verify-email
POST /api/auth/resend-verification

// Cambio de contraseña
POST /api/auth/change-password
```

### Formato de Respuesta Esperado
```typescript
interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: string[];
  timestamp: string;
}
```

## 📁 Estructura del Proyecto

```
src/
├── app/
│   ├── core/                    # Servicios core, guards, interceptors
│   │   ├── guards/             # AuthGuard, GuestGuard
│   │   ├── interceptors/       # AuthInterceptor
│   │   ├── models/            # Interfaces y tipos
│   │   └── services/          # AuthService, ApiService
│   ├── features/              # Módulos de funcionalidades
│   │   ├── auth/              # Componentes de autenticación
│   │   ├── dashboard/         # Dashboard principal
│   │   ├── privacy-policy/    # Política de privacidad
│   │   └── not-found/         # Página 404
│   ├── shared/                # Componentes compartidos
│   │   └── components/        # Navbar, Footer
│   ├── app.component.ts       # Componente raíz
│   ├── app.config.ts          # Configuración de la app
│   └── app.routes.ts          # Rutas principales
├── environments/              # Variables de entorno
├── assets/                    # Recursos estáticos
└── styles.scss               # Estilos globales
```

## 🎯 Rutas Disponibles

### Rutas Públicas (Guest)
- `/auth/login` - Inicio de sesión
- `/auth/register` - Registro de usuario
- `/auth/forgot-password` - Recuperar contraseña
- `/auth/reset-password` - Restablecer contraseña
- `/auth/verify-email` - Verificar email
- `/privacy-policy` - Política de privacidad

### Rutas Protegidas (Auth)
- `/dashboard` - Dashboard principal
- `/profile` - Perfil de usuario
- `/settings` - Configuración

### Rutas de Error
- `/**` - Página 404

## 🔧 Personalización

### Cambiar Colores
Edita las variables CSS en `src/styles.scss`:
```scss
:root {
  --primary-color: #007bff;    // Tu color primario
  --secondary-color: #6c757d;  // Tu color secundario
  // ... más colores
}
```

### Modificar API URLs
Edita `src/environments/environment.ts`:
```typescript
export const environment = {
  apiUrl: 'https://tu-api.com/api',
  // ... otras configuraciones
};
```

### Personalizar Componentes
Todos los componentes son **standalone** y pueden ser modificados independientemente.

## 🧪 Testing

```bash
# Tests unitarios
npm run test

# Tests e2e
npm run e2e

# Coverage
npm run test:coverage
```

## 📦 Build para Producción

```bash
# Build optimizado
npm run build

# Los archivos se generan en dist/
```

## 🔒 Características de Seguridad

### Implementadas
- **JWT Tokens** con refresh automático
- **Guards** para protección de rutas
- **Interceptors** para headers de autorización
- **Validación** client-side
- **Encriptación** de comunicaciones (HTTPS)

### Recomendaciones para Producción
- Implementar **CSRF protection**
- Configurar **Content Security Policy**
- Usar **HTTPS** en todas las comunicaciones
- Implementar **rate limiting**
- Validar datos en el **backend**

## 🤝 Integración con NestJS

Esta plantilla está diseñada para trabajar perfectamente con NestJS. Ejemplo de controlador:

```typescript
@Controller('auth')
export class AuthController {
  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return {
      success: true,
      message: 'Login successful',
      data: {
        user: { /* datos del usuario */ },
        token: 'jwt-token',
        refreshToken: 'refresh-token'
      },
      timestamp: new Date().toISOString()
    };
  }
}
```

## 📚 Tecnologías Utilizadas

- **Angular 20** - Framework principal
- **TypeScript** - Lenguaje de programación
- **Bootstrap 5** - Framework CSS
- **RxJS** - Programación reactiva
- **Angular Router** - Navegación
- **Angular Forms** - Formularios reactivos

## 🆘 Soporte

Si tienes problemas o preguntas:

1. Revisa la [documentación](#)
2. Busca en [issues existentes](#)
3. Crea un [nuevo issue](#)

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 🚀 Próximas Características

- [ ] Autenticación con Google/GitHub
- [ ] Sistema de roles avanzado
- [ ] Modo oscuro
- [ ] PWA (Progressive Web App)
- [ ] Internacionalización (i18n)
- [ ] Tests automatizados

---

**Desarrollado con ❤️ usando Angular 20 y las mejores prácticas** 