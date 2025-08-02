declare module 'next-pwa' {
  import type { NextConfig } from 'next';
  
  interface PWAConfig {
    dest: string;
    register: boolean;
    skipWaiting: boolean;
    disable?: boolean;
    runtimeCaching?: any[];
  }
  
  interface NextPWAConfig extends NextConfig {
    pwa?: PWAConfig;
  }
  
  function withPWA(config?: NextPWAConfig): NextConfig;
  export default withPWA;
} 