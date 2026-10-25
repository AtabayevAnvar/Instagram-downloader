"use client";

import React, { useState } from "react";
import { Clipboard, X, Search, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "../ui/Button";
import { getDictionary } from "../../lib/i18n";

interface UrlInputProps {
  locale: string;
  onResolve: (url: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  onClear: () => void;
}

export const UrlInput: React.FC<UrlInputProps> = ({
  locale,
  onResolve,
  isLoading,
  error,
  onClear,
}) => {
  const dict = getDictionary(locale);
  const [url, setUrl] = useState("");
  const [clientError, setClientError] = useState<string | null>(null);

  const handlePaste = async () => {
    try {
      if (navigator?.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setUrl(text.trim());
          setClientError(null);
        }
      }
    } catch {
      // Fallback if clipboard permission denied
    }
  };

  const handleClear = () => {
    setUrl("");
    setClientError(null);
    onClear();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientError(null);

    const trimmed = url.trim();
    if (!trimmed) {
      setClientError(dict.states.empty);
      return;
    }

    if (!trimmed.toLowerCase().includes("instagram.com") && !trimmed.toLowerCase().includes("instagr.am")) {
      setClientError(dict.states.invalidUrl);
      return;
    }

    await onResolve(trimmed);
  };

  const displayedError = clientError || error;

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative flex items-center bg-white border-2 border-border focus-within:border-primary rounded-lg shadow-sm transition-all overflow-hidden p-1.5">
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (clientError) setClientError(null);
            }}
            placeholder={dict.downloader.inputPlaceholder}
            className="w-full px-3 py-3 text-sm sm:text-base text-textPrimary placeholder:text-textSecondary/60 focus:outline-none bg-transparent"
            disabled={isLoading}
            aria-label="Instagram Media URL"
          />

          <div className="flex items-center gap-1.5 shrink-0 pr-1">
            {url ? (
              <button
                type="button"
                onClick={handleClear}
                className="p-2 text-textSecondary hover:text-textPrimary rounded-md hover:bg-surface transition-colors"
                title={dict.downloader.clear}
                aria-label={dict.downloader.clear}
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePaste}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-textSecondary hover:text-textPrimary bg-surface hover:bg-border rounded-md border border-border transition-colors"
                title={dict.downloader.paste}
              >
                <Clipboard className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{dict.downloader.paste}</span>
              </button>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isLoading}
              className="px-5 py-2.5 shadow-sm rounded-md"
            >
              {!isLoading && <Search className="w-4 h-4 mr-1.5 stroke-[2.5]" />}
              <span>{dict.downloader.submit}</span>
            </Button>
          </div>
        </div>

        {/* Loading Indicator */}
        {isLoading && (
          <div className="mt-3 flex items-center justify-center gap-2 text-sm text-textSecondary animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span>{dict.states.loading}</span>
          </div>
        )}

        {/* Error Alert Box */}
        {displayedError && !isLoading && (
          <div className="mt-3 p-3 bg-red-50 border border-status-error/30 rounded-md flex items-center gap-2.5 text-status-error text-sm animate-in fade-in slide-in-from-top-1">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="font-medium">{displayedError}</span>
          </div>
        )}
      </form>
    </div>
  );
};
