# Deployment Guide

## 🚀 Deployment Overview

Comprehensive deployment guide following **Jarabesoft Coding Standards v1.2.0** for production-ready Angular 19 applications.

## 🏗 Build Configuration

### **Production Build**

```bash
# ✅ Standard production build
npm run build

# ✅ Build with specific environment
ng build --configuration production

# ✅ Analyze bundle size
npm run analyze
```

### **Environment Configuration**

```typescript
// ✅ src/environments/environment.prod.ts - Jarabesoft Standards
export const environment = {
    production: true,
    apiUrl: 'https://api.yourapp.com/api',
    appName: 'Angular Auth Template',
    version: '1.0.0',
    enableAnalytics: true,
    logLevel: 'error'
};
```

### **Build Optimization (angular.json)**

```json
{
    "production": {
        "optimization": {
            "scripts": true,
            "styles": {
                "minify": true,
                "inlineCritical": true
            },
            "fonts": true
        },
        "outputHashing": "all",
        "sourceMap": false,
        "extractCss": true,
        "namedChunks": false,
        "extractLicenses": true,
        "vendorChunk": false,
        "buildOptimizer": true,
        "budgets": [
            {
                "type": "initial",
                "maximumWarning": "2mb",
                "maximumError": "5mb"
            }
        ]
    }
}
```

## 🌐 Hosting Options

### **1. Firebase Hosting**

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Initialize Firebase
firebase init hosting

# Build and deploy
npm run build
firebase deploy
```

**firebase.json Configuration**:
```json
{
    "hosting": {
        "public": "dist/angular-auth-template",
        "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
        "rewrites": [
            {
                "source": "**",
                "destination": "/index.html"
            }
        ],
        "headers": [
            {
                "source": "**/*.@(eot|otf|ttf|ttc|woff|woff2|font.css)",
                "headers": [
                    {
                        "key": "Access-Control-Allow-Origin",
                        "value": "*"
                    }
                ]
            }
        ]
    }
}
```

### **2. Vercel Deployment**

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

**vercel.json Configuration**:
```json
{
    "version": 2,
    "builds": [
        {
            "src": "package.json",
            "use": "@vercel/static-build",
            "config": {
                "distDir": "dist/angular-auth-template"
            }
        }
    ],
    "routes": [
        {
            "src": "/(.*)",
            "dest": "/index.html"
        }
    ]
}
```

### **3. Netlify Deployment**

**netlify.toml Configuration**:
```toml
[build]
    command = "npm run build"
    publish = "dist/angular-auth-template"

[[redirects]]
    from = "/*"
    to = "/index.html"
    status = 200

[build.environment]
    NODE_VERSION = "18"
```

### **4. AWS S3 + CloudFront**

```bash
# Build application
npm run build

# Install AWS CLI
aws configure

# Upload to S3
aws s3 sync dist/angular-auth-template/ s3://your-bucket-name --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"
```

### **5. Docker Deployment**

**Dockerfile**:
```dockerfile
# ✅ Multi-stage build following best practices
# Stage 1: Build the application
FROM node:18-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

# Stage 2: Serve the application
FROM nginx:alpine

# Copy built application
COPY --from=builder /app/dist/angular-auth-template /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

**nginx.conf**:
```nginx
events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    server {
        listen 80;
        server_name localhost;
        root /usr/share/nginx/html;
        index index.html;

        # Handle Angular routing
        location / {
            try_files $uri $uri/ /index.html;
        }

        # Security headers
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-XSS-Protection "1; mode=block" always;

        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
}
```

**Docker Commands**:
```bash
# Build image
docker build -t angular-auth-template .

# Run container
docker run -p 80:80 angular-auth-template

# Push to registry
docker tag angular-auth-template your-registry/angular-auth-template
docker push your-registry/angular-auth-template
```

## 🔒 Security Configuration

### **Content Security Policy (CSP)**

```html
<!-- ✅ index.html - Security headers -->
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; 
               script-src 'self' 'unsafe-inline'; 
               style-src 'self' 'unsafe-inline'; 
               img-src 'self' data: https:; 
               font-src 'self' data:;">
```

### **Environment Variables (Production)**

```bash
# ✅ Production environment variables
export NODE_ENV=production
export API_URL=https://api.yourapp.com
export ENABLE_ANALYTICS=true
export LOG_LEVEL=error
```

### **SSL/HTTPS Configuration**

```typescript
// ✅ Force HTTPS in production
export const environment = {
    production: true,
    apiUrl: 'https://api.yourapp.com/api', // Always HTTPS
    forceHttps: true
};
```

## 📊 Performance Optimization

### **Bundle Analysis**

```bash
# Analyze bundle size
ng build --stats-json
npx webpack-bundle-analyzer dist/angular-auth-template/stats.json
```

### **Lazy Loading Verification**

```typescript
// ✅ Verify lazy loading implementation
const routes: Routes = [
    {
        path: 'auth',
        loadChildren: () => import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES)
    },
    {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
    }
];
```

### **Service Worker (PWA)**

```bash
# Add PWA support
ng add @angular/pwa

# Build with service worker
ng build --configuration production
```

## 🔄 CI/CD Pipeline

### **GitHub Actions Workflow**

**.github/workflows/deploy.yml**:
```yaml
name: Deploy to Production

on:
    push:
        branches: [main]

jobs:
    test:
        runs-on: ubuntu-latest
        
        steps:
            - uses: actions/checkout@v3
            
            - name: Setup Node.js
              uses: actions/setup-node@v3
              with:
                  node-version: '18'
                  cache: 'npm'
            
            - name: Install dependencies
              run: npm ci
            
            - name: Run tests
              run: npm run test:ci
            
            - name: Run linting
              run: npm run lint
    
    build-and-deploy:
        needs: test
        runs-on: ubuntu-latest
        
        steps:
            - uses: actions/checkout@v3
            
            - name: Setup Node.js
              uses: actions/setup-node@v3
              with:
                  node-version: '18'
                  cache: 'npm'
            
            - name: Install dependencies
              run: npm ci
            
            - name: Build application
              run: npm run build
            
            - name: Deploy to Firebase
              uses: FirebaseExtended/action-hosting-deploy@v0
              with:
                  repoToken: '${{ secrets.GITHUB_TOKEN }}'
                  firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
                  projectId: your-project-id
```

### **GitLab CI/CD Pipeline**

**.gitlab-ci.yml**:
```yaml
stages:
    - test
    - build
    - deploy

variables:
    NODE_VERSION: "18"

test:
    stage: test
    image: node:$NODE_VERSION
    script:
        - npm ci
        - npm run test:ci
        - npm run lint
    
build:
    stage: build
    image: node:$NODE_VERSION
    script:
        - npm ci
        - npm run build
    artifacts:
        paths:
            - dist/
        expire_in: 1 hour

deploy:
    stage: deploy
    image: node:$NODE_VERSION
    script:
        - npm install -g firebase-tools
        - firebase deploy --token $FIREBASE_TOKEN
    only:
        - main
```

## 📋 Pre-deployment Checklist

### **Code Quality**
- [ ] All tests passing (`npm run test:ci`)
- [ ] Linting passes (`npm run lint`)
- [ ] Build succeeds (`npm run build`)
- [ ] Bundle size within limits
- [ ] No console errors in production build

### **Security**
- [ ] Environment variables configured
- [ ] API endpoints using HTTPS
- [ ] Authentication tokens secured
- [ ] CSP headers configured
- [ ] Security headers implemented

### **Performance**
- [ ] Lazy loading implemented
- [ ] Images optimized
- [ ] Bundle analysis completed
- [ ] Service worker configured (if PWA)
- [ ] Cache headers configured

### **SEO & Meta**
- [ ] Meta tags configured
- [ ] Open Graph tags added
- [ ] Structured data implemented
- [ ] Sitemap generated
- [ ] Robots.txt configured

## 🔍 Monitoring and Logging

### **Error Tracking**

```typescript
// ✅ Production error handling
export class GlobalErrorHandler implements ErrorHandler {
    handleError(error: Error): void {
        // Log to external service (Sentry, LogRocket, etc.)
        console.error('Global error:', error);
        
        // Send to monitoring service
        if (environment.production) {
            this.SendErrorToMonitoringService(error);
        }
    }
    
    private SendErrorToMonitoringService(error: Error): void {
        // Implementation for error tracking service
    }
}
```

### **Analytics Integration**

```typescript
// ✅ Google Analytics setup
export class AnalyticsService {
    constructor() {
        if (environment.enableAnalytics) {
            this.InitializeGoogleAnalytics();
        }
    }
    
    private InitializeGoogleAnalytics(): void {
        // GA4 implementation
    }
    
    public TrackPageView(pageName: string): void {
        // Track page views
    }
    
    public TrackEvent(eventName: string, eventData: any): void {
        // Track custom events
    }
}
```

## 🚨 Rollback Strategy

### **Deployment Rollback**

```bash
# ✅ Firebase rollback
firebase hosting:channel:deploy previous-version

# ✅ Vercel rollback
vercel --prod --rollback

# ✅ Docker rollback
docker tag previous-version:latest current-version:latest
docker push your-registry/current-version:latest
```

### **Database Migration Rollback**

```bash
# If using database migrations
npm run migrate:rollback
```

---

**Deployment follows Jarabesoft Coding Standards v1.2.0 and production best practices** ✅ 