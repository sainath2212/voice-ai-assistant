export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

export class InstallPromptManager {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private installButton: HTMLElement | null = null;

  constructor() {
    this.handleBeforeInstallPrompt = this.handleBeforeInstallPrompt.bind(this);
    this.handleAppInstalled = this.handleAppInstalled.bind(this);
  }

  init() {
    // Listen for the beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt);
    
    // Listen for the appinstalled event
    window.addEventListener('appinstalled', this.handleAppInstalled);
  }

  destroy() {
    window.removeEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt);
    window.removeEventListener('appinstalled', this.handleAppInstalled);
  }

  private handleBeforeInstallPrompt(e: BeforeInstallPromptEvent) {
    console.log('beforeinstallprompt event fired');
    
    // Prevent Chrome 67 and earlier from automatically showing the prompt
    e.preventDefault();
    
    // Stash the event so it can be triggered later
    this.deferredPrompt = e;
    
    // Show the install button
    this.showInstallButton();
  }

  private handleAppInstalled() {
    console.log('PWA was installed');
    this.hideInstallButton();
    this.deferredPrompt = null;
  }

  setInstallButton(button: HTMLElement) {
    this.installButton = button;
    button.addEventListener('click', this.triggerInstall.bind(this));
    
    // Hide button initially
    this.hideInstallButton();
  }

  private showInstallButton() {
    if (this.installButton) {
      this.installButton.style.display = 'block';
    }
  }

  private hideInstallButton() {
    if (this.installButton) {
      this.installButton.style.display = 'none';
    }
  }

  private async triggerInstall() {
    if (!this.deferredPrompt) {
      console.log('No install prompt available');
      return;
    }

    // Show the install prompt
    this.deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await this.deferredPrompt.userChoice;
    
    console.log(`User response to the install prompt: ${outcome}`);
    
    // Clear the deferredPrompt
    this.deferredPrompt = null;
    
    // Hide the install button
    this.hideInstallButton();
  }

  // Check if the app is already installed
  isInstalled(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches ||
           (window.navigator as NavigatorWithStandalone).standalone === true;
  }

  // Check if the browser supports PWA installation
  isSupported(): boolean {
    return 'serviceWorker' in navigator && 'PushManager' in window;
  }
}

// Create a singleton instance
export const installPromptManager = new InstallPromptManager(); 