"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready: () => void;
        expand: () => void;
      };
    };
  }
}

export function TelegramWebAppInit() {
  useEffect(() => {
    const wa = window.Telegram?.WebApp;
    if (!wa) return;
    try {
      wa.ready();
      wa.expand();
    } catch {
      // Ignore outside Telegram client
    }
  }, []);

  return null;
}
