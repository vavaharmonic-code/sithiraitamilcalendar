import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Google Maps Platform Tier 1 quota & auth failure listener
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};
const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('App render error:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0B0907] text-[#F8F4EE] p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#171411] p-6 text-center space-y-4 shadow-xl">
            <h1 className="text-lg font-extrabold text-[#F59E0B]">
              சித்திரை தமிழ் நாட்காட்டி
            </h1>
            <p className="text-xs sm:text-sm text-[#DCD4CA] leading-relaxed">
              சிறிய தொழில்நுட்பத் தடை ஏற்பட்டது. பக்கத்தைப் புதுப்பித்து மீண்டும் தொடரவும்.
              <br />
              A temporary issue occurred. Please reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white font-bold text-sm shadow-md cursor-pointer"
            >
              புதுப்பி / Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

registerSW({
  immediate: true,
  onOfflineReady() {
    // Offline precache ready
  },
});

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
