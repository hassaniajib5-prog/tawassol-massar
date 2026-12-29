import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ma.tawassol.massar',
  appName: 'Tawassol MASSAR',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
