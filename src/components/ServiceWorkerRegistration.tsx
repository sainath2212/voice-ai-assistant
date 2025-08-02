'use client';

import { useEffect } from 'react';
import { installPromptManager } from '@/utils/install-prompt';

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    // Register service worker
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((registration) => {
            console.log('SW registered: ', registration);
          })
          .catch((registrationError) => {
            console.log('SW registration failed: ', registrationError);
          });
      });
    }

    // Initialize install prompt manager
    installPromptManager.init();

    // Cleanup on unmount
    return () => {
      installPromptManager.destroy();
    };
  }, []);

  return null; // This component doesn't render anything
} 