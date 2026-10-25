"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Download, Film, Image as ImageIcon, Archive, RotateCcw, CheckCircle2 } from "lucide-react";
import type { ResolvedMedia, MediaItem } from "@instasave/contracts";
import { Button } from "../ui/Button";
import { apiClient } from "../../lib/api-client";
import { getDictionary, formatString } from "../../lib/i18n";

interface MediaPreviewProps {
  locale: string;
  media: ResolvedMedia;
  onReset: () => void;
}

export const MediaPreview: React.FC<MediaPreviewProps> = ({ locale, media, onReset }) => {
  const dict = getDictionary(locale);
  const [downloadingItemId, setDownloadingItemId] = useState<string | null>(null);
  const [isCreatingZip, setIsCreatingZip] = useState(false);
  const [downloadSuccessItem, setDownloadSuccessItem] = useState<string | null>(null);

  const handleDownloadItem = async (item: MediaItem) => {
    try {
      setDownloadingItemId(item.id);
      const res = await apiClient.createDownloadToken(media.id, item.id, media.accessToken);

      // Trigger native browser download via invisible anchor tag
      const a = document.createElement("a");
      a.href = res.downloadUrl;
      a.download = item.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setDownloadSuccessItem(item.id);
      setTimeout(() => setDownloadSuccessItem(null), 3000);
    } catch (err: any) {
      alert(err.message || dict.states.downloadError);
    } finally {
      setDownloadingItemId(null);
    }
  };

  const handleDownloadZip = async () => {
    try {
      setIsCreatingZip(true);
      const res = await apiClient.createArchiveJob(media.id, media.accessToken);

      const a = document.createElement("a");
      a.href = res.archiveUrl;
      a.download = `instasave_${media.id}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err: any) {
      alert(err.message || dict.states.downloadError);
    } finally {
      setIsCreatingZip(false);
    }
  };

  const isCarousel = media.items.length > 1;

  return (
    <div className="w-full max-w-2xl mx-auto mt-8 bg-white border border-border rounded-lg shadow-sm p-4 sm:p-6 animate-in fade-in zoom-in-95 duration-200">
      {/* Author and Caption Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          {media.author?.avatarUrl ? (
            <img
              src={media.author.avatarUrl}
              alt={media.author.username || "Creator"}
              className="w-10 h-10 rounded-full object-cover border border-border"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-primary-light text-primary flex items-center justify-center font-bold text-sm">
              IG
            </div>
          )}
          <div>
            <h4 className="font-semibold text-textPrimary text-sm sm:text-base">
              {media.author?.fullName || media.author?.username || "Instagram Creator"}
            </h4>
            {media.author?.username && (
              <p className="text-xs text-textSecondary">@{media.author.username}</p>
            )}
          </div>
        </div>

        <button
          onClick={onReset}
          className="flex items-center gap-1.5 text-xs font-medium text-textSecondary hover:text-textPrimary px-2.5 py-1.5 rounded-md hover:bg-surface border border-border transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{dict.downloader.newSearch}</span>
        </button>
      </div>

      {/* Caption Preview */}
      {media.caption && (
        <p className="text-xs sm:text-sm text-textSecondary mt-3 line-clamp-2 leading-relaxed">
          {media.caption}
        </p>
      )}

      {/* Carousel Header & ZIP download button */}
      {isCarousel && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 p-3 bg-surface rounded-md border border-border">
          <span className="text-xs sm:text-sm font-medium text-textPrimary">
            {formatString(dict.downloader.carouselCount, { count: media.items.length })}
          </span>
          <Button
            variant="primary"
            size="sm"
            onClick={handleDownloadZip}
            isLoading={isCreatingZip}
            className="text-xs"
          >
            <Archive className="w-3.5 h-3.5 mr-1.5" />
            <span>{isCreatingZip ? dict.downloader.preparingZip : dict.downloader.downloadAllZip}</span>
          </Button>
        </div>
      )}

      {/* Items Grid / List */}
      <div className={`mt-5 ${isCarousel ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : "flex flex-col items-center"}`}>
        {media.items.map((item, idx) => (
          <div
            key={item.id}
            className={`flex flex-col items-center bg-surface border border-border rounded-md p-3 w-full ${
              !isCarousel ? "max-w-md" : ""
            }`}
          >
            {/* Thumbnail Preview */}
            <div className="relative w-full aspect-square rounded-sm overflow-hidden bg-zinc-900 flex items-center justify-center">
              {item.thumbnailUrl ? (
                <img
                  src={item.thumbnailUrl}
                  alt={item.filename}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-white/40">
                  {item.type === "video" ? <Film className="w-12 h-12" /> : <ImageIcon className="w-12 h-12" />}
                </div>
              )}

              {/* Type Badge */}
              <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 backdrop-blur-md rounded-sm text-[10px] font-semibold text-white flex items-center gap-1">
                {item.type === "video" ? <Film className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                <span className="uppercase">{item.type}</span>
              </div>

              {/* Item number badge if carousel */}
              {isCarousel && (
                <div className="absolute top-2 right-2 px-2 py-0.5 bg-black/60 rounded-sm text-[11px] text-white font-medium">
                  #{idx + 1}
                </div>
              )}
            </div>

            {/* Info & Download CTA */}
            <div className="w-full mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-textSecondary truncate max-w-[150px]">
                {item.filename}
              </span>

              <Button
                variant={downloadSuccessItem === item.id ? "secondary" : "primary"}
                size="sm"
                onClick={() => handleDownloadItem(item)}
                isLoading={downloadingItemId === item.id}
                className="text-xs font-semibold"
              >
                {downloadSuccessItem === item.id ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-status-success" />
                    <span>Yuklandi</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 mr-1" />
                    <span>
                      {item.type === "video"
                        ? dict.downloader.downloadVideo
                        : dict.downloader.downloadImage}
                    </span>
                  </>
                )}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
