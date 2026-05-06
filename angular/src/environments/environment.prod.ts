// ✅ Jarabesoft Standard: PascalCase file naming, English comments
export const environment = {
  production: true,
  apiUrl: '${API_URL:-https://strategalsl.com/api}',
  appName: 'Strategal',
  version: '1.0.0',
  appDescription: 'Strategal - Sistema de gestión legal',
  supportEmail: 'support@strategalsl.com',
  privacyPolicyUrl: '/privacy-policy',
  termsOfServiceUrl: '/terms',
  features: {
    enableRegistration: true,
    enablePasswordReset: true,
    enableEmailVerification: true,
    enableRoleManagement: true,
    enableToastNotifications: true
  }
}; 