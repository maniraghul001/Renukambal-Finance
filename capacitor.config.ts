import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.renukambalfinance.app',
  appName: 'ரேணுகாம்பாள் பைனான்ஸ்',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#5B1424',
  },
};

export default config;
