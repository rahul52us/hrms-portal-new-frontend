import type { CapacitorConfig } from '@capacitor/cli';

const serverUrl =
  process.env.CAPACITOR_SERVER_URL ||
  (process.env.CAPACITOR_DEV_SERVER === 'true' ? 'http://10.0.2.2:3000' : undefined);

const config: CapacitorConfig = {
  appId: 'com.hrms.frontend',
  appName: 'HRMS',
  webDir: 'out',
  server: serverUrl
    ? {
        url: serverUrl,
        cleartext: serverUrl.startsWith('http://'),
      }
    : {
        androidScheme: 'http',
        allowNavigation: ['hrms-portal-new-backend.vercel.app', '10.0.2.2'],
        cleartext: true,
      },
};

export default config;
