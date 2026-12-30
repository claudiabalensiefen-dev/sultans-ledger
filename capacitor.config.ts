import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sultansledger.game',
  appName: "The Sultan's Ledger",
  webDir: 'dist',
  android: {
    backgroundColor: '#0D0A0B',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
