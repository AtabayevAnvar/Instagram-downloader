"use client";

import React, { useState } from "react";
import type { ResolvedMedia } from "@instasave/contracts";
import { UrlInput } from "../../components/downloader/UrlInput";
import { MediaPreview } from "../../components/media-preview/MediaPreview";
import { AdSlot } from "../../components/feedback/AdSlot";
import { apiClient } from "../../lib/api-client";
import { getDictionary } from "../../lib/i18n";

export const ResolveMediaSection: React.FC<{ locale: string; defaultPlaceholder?: string }> = ({
  locale,
}) => {
  const dict = getDictionary(locale);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolvedMedia, setResolvedMedia] = useState<ResolvedMedia | null>(null);

  const handleResolve = async (url: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await apiClient.resolveMedia(url);
      setResolvedMedia(data);
    } catch (err: any) {
      if (err.code === "NOT_FOUND" || err.code === "CONTENT_BLOCKED") {
        setError(dict.states.notFound);
      } else if (err.code === "RATE_LIMIT" || err.code === "RATE_LIMIT_EXCEEDED") {
        setError(dict.states.rateLimit);
      } else if (err.code === "UNSUPPORTED_TYPE") {
        setError(dict.states.unsupported);
      } else if (err.code === "TIMEOUT") {
        setError(dict.states.timeout);
      } else {
        setError(err.message || dict.states.downloadError);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setResolvedMedia(null);
    setError(null);
  };

  return (
    <div className="w-full">
      <UrlInput
        locale={locale}
        onResolve={handleResolve}
        isLoading={isLoading}
        error={error}
        onClear={handleReset}
      />

      <AdSlot slotId="header_banner" />

      {resolvedMedia && (
        <MediaPreview
          locale={locale}
          media={resolvedMedia}
          onReset={handleReset}
        />
      )}
    </div>
  );
};
