import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.whisper.music',
  appName: 'WHISPER MUSIC',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    backgroundColor: '#090b0a'
  }
};

export default config;
