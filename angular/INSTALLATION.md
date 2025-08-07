# 📋 Guía de Instalación - Angular Auth Template

Esta guía te llevará paso a paso para configurar y ejecutar la plantilla de autenticación de Angular.

## ⚡ Instalación Rápida

### 1. Prerrequisitos

Asegúrate de tener instalado:

```bash
# Verificar versiones
node --version    # v18.0.0 o superior
npm --version     # v8.0.0 o superior
```

Si no tienes Node.js instalado:
- Descarga desde [nodejs.org](https://nodejs.org/)
- O usa un gestor de versiones como [nvm](https://github.com/nvm-sh/nvm)

### 2. Instalar Angular CLI

```bash
# Instalar Angular CLI globalmente
npm install -g @angular/cli@20

# Verificar instalación
ng version
```

### 3. Clonar e Instalar

```bash
# Clonar el repositorio
git clone <repository-url>
cd angular-auth-template

# Instalar dependencias
npm install
```

### 4. Configurar Variables de Entorno

Edita `src/environments/environment.ts`:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api',    // 🔄 Cambia por tu URL de NestJS
  appName: 'Mi Aplicación',               // 🔄 Cambia el nombre de tu app
  version: '1.0.0'
};
```

Para producción, edita `src/environments/environment.prod.ts`:

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://mi-api.com/api',       // 🔄 URL de producción
  appName: 'Mi Aplicación',
  version: '1.0.0'
};
```

### 5. Ejecutar la Aplicación

```bash
# Modo desarrollo
npm start

# O usando Angular CLI directamente
ng serve
```

Abre tu navegador en: `http://localhost:4200`

## 🚀 Configuración Avanzada

### Cambiar Puerto

```bash
# Ejecutar en puerto personalizado
ng serve --port 4300
```

O modifica `angular.json`:

```json
"serve": {
  "builder": "@angular-devkit/build-angular:dev-server",
  "options": {
    "port": 4300
  }
}
```

### Configurar Proxy para API

Si tu API está en un puerto diferente, crea `proxy.conf.json`:

```json
{
  "/api/*": {
    "target": "http://localhost:3000",
    "secure": true,
    "changeOrigin": true,
    "logLevel": "debug"
  }
}
```

Luego ejecuta:

```bash
ng serve --proxy-config proxy.conf.json
```

### Habilitar HTTPS

```bash
ng serve --ssl
```

O crea certificados locales:

```bash
ng serve --ssl --ssl-cert path/to/cert.pem --ssl-key path/to/key.pem
```

## 🔧 Personalización

### Cambiar Tema/Colores

Edita `src/styles.scss`:

```scss
:root {
  --primary-color: #667eea;        // 🎨 Tu color primario
  --secondary-color: #764ba2;      // 🎨 Tu color secundario
  --success-color: #28a745;        
  --danger-color: #dc3545;         
  --warning-color: #ffc107;        
  --info-color: #17a2b8;           
}
```

### Personalizar Bootstrap

Si quieres personalizar Bootstrap, instala SASS:

```bash
npm install sass --save-dev
```

Crea `src/scss/custom-bootstrap.scss`:

```scss
// Personalizar variables de Bootstrap
$primary: #667eea;
$secondary: #764ba2;

// Importar Bootstrap
@import '~bootstrap/scss/bootstrap';
```

### Agregar Iconos Adicionales

La plantilla usa Bootstrap Icons. Para más iconos:

```bash
npm install bootstrap-icons
```

## 🧪 Comandos de Desarrollo

```bash
# Desarrollo
npm start                    # Iniciar servidor dev
npm run build               # Build para producción
npm run build:dev           # Build para desarrollo
npm run watch               # Build en modo watch

# Testing
npm test                    # Tests unitarios
npm run test:coverage       # Tests con coverage
npm run e2e                 # Tests end-to-end

# Linting y Formato
npm run lint                # Linter
npm run lint:fix            # Arreglar errores de lint
npm run format              # Formatear código
```

## 📦 Estructura de Comandos NPM

```json
{
  "scripts": {
    "ng": "ng",
    "start": "ng serve",
    "build": "ng build",
    "build:prod": "ng build --configuration production",
    "watch": "ng build --watch --configuration development",
    "test": "ng test",
    "test:coverage": "ng test --code-coverage",
    "lint": "ng lint",
    "e2e": "ng e2e"
  }
}
```

## 🔍 Verificación de Instalación

### 1. Verificar que todo funciona:

```bash
# El servidor debe iniciar sin errores
npm start
```

### 2. Verificar rutas principales:

- `http://localhost:4200/` → Redirige a dashboard o login
- `http://localhost:4200/auth/login` → Página de login
- `http://localhost:4200/auth/register` → Página de registro
- `http://localhost:4200/privacy-policy` → Política de privacidad

### 3. Verificar funcionalidades:

- ✅ Navegación entre páginas
- ✅ Formularios respondan correctamente
- ✅ Validación de campos
- ✅ Diseño responsive
- ✅ Iconos Bootstrap carguen

## 🐛 Solución de Problemas

### Problema: Error de dependencias

```bash
# Limpiar cache y reinstalar
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

### Problema: Puerto ocupado

```bash
# Cambiar puerto
ng serve --port 4201
```

### Problema: Errores de TypeScript

```bash
# Verificar versión de TypeScript
npm list typescript

# Instalar versión compatible
npm install typescript@~5.6.0 --save-dev
```

### Problema: Bootstrap no carga

Verifica que `angular.json` incluya Bootstrap:

```json
"styles": [
  "node_modules/bootstrap/dist/css/bootstrap.min.css",
  "src/styles.scss"
],
"scripts": [
  "node_modules/bootstrap/dist/js/bootstrap.bundle.min.js"
]
```

## 🚀 Despliegue

### Build para Producción

```bash
npm run build:prod
```

Los archivos se generan en `dist/angular-auth-template/`

### Variables de Entorno en Producción

1. Edita `src/environments/environment.prod.ts`
2. Configura tu servidor web para servir los archivos estáticos
3. Configura redirects para SPA (Single Page Application)

### Ejemplo de configuración Nginx:

```nginx
server {
    listen 80;
    server_name mi-app.com;
    root /path/to/dist/angular-auth-template;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## ✅ Lista de Verificación Final

- [ ] Node.js 18+ instalado
- [ ] Angular CLI 20+ instalado
- [ ] Dependencias instaladas (`npm install`)
- [ ] Variables de entorno configuradas
- [ ] Aplicación arranca sin errores (`npm start`)
- [ ] Todas las rutas cargan correctamente
- [ ] Formularios funcionan
- [ ] Estilos se aplican correctamente
- [ ] API URL apunta a tu backend NestJS

---

🎉 **¡Listo!** Tu plantilla de Angular está configurada y funcionando.

Para más ayuda, consulta el [README.md](./README.md) o crea un issue en el repositorio. 