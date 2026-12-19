"use client";

import React, { useState } from "react";
import { Download, Film, Image as ImageIcon, Archive, RotateCcw, CheckCircle2, Info, AlertCircle } from "lucide-react";
import type { ResolvedMedia, MediaItem } from "@instasave/contracts";
import { Button } from "../ui/Button";
import { apiClient, resolveApiUrl } from "../../lib/api-client";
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
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadItem = async (item: MediaItem) => {
    try {
      setDownloadError(null);
      setDownloadingItemId(item.id);
      const res = await apiClient.createDownloadToken(media.id, item.id, media.accessToken);

      // Trigger native browser download via resolved API URL
      const a = document.createElement("a");
      a.href = resolveApiUrl(res.downloadUrl);
      a.download = item.filename;
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setDownloadSuccessItem(item.id);
      setTimeout(() => setDownloadSuccessItem(null), 3000);
    } catch (err: any) {
      setDownloadError(err.message || dict.states.downloadError);
    } finally {
      setDownloadingItemId(null);
    }
  };

  const handleDownloadZip = async () => {
    try {
      setDownloadError(null);
      setIsCreatingZip(true);
      const res = await apiClient.createArchiveJob(media.id, media.accessToken);

      const a = document.createElement("a");
      a.href = resolveApiUrl(res.archiveUrl);
      a.download = `instasave_${media.id}.zip`;
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err: any) {
      setDownloadError(err.message || dict.states.downloadError);
    } finally {
      setIsCreatingZip(false);
    }
  };

  const isCarousel = media.items.length > 1;
  const isMock = media.provider === "mock";

  return (
    <div className="w-full max-w-2xl mx-auto mt-6 bg-white border border-border rounded-lg shadow-sm p-4 sm:p-6 animate-in fade-in zoom-in-95 duration-200">
      {/* Mock Provider Notice */}
      {isMock && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-md flex items-start gap-2.5 text-xs text-amber-800">
          <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <span className="font-bold">Test (Mock) rejimi faol: </span>
            Hozircha tizim arxitektura va yuklab olishni sinash uchun namuna preview ko'rsatmoqda. Haqiqiy Instagram postlarini yuklash uchun <code className="bg-amber-100 px-1 py-0.5 rounded">.env</code> faylida RapidAPI kalitini sozlang.
          </div>
        </div>
      )}

      {/* Download Error Banner */}
      {downloadError && (
        <div className="mb-4 p-3 bg-red-50 border border-status-error/30 rounded-md flex items-center gap-2 text-xs text-status-error">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="font-medium">{downloadError}</span>
        </div>
      )}

      {/* Author and Action Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          {media.author?.avatarUrl ? (
            <img
              src={media.author.avatarUrl}
              alt={media.author.username || "Creator"}
              referrerPolicy="no-referrer"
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

      {/* TOP Prominent Download Button for single items */}
      {!isCarousel && media.items[0] && (
        <div className="mt-4 p-3 bg-surface rounded-md border border-border flex items-center justify-between gap-3">
          <span className="text-xs text-textSecondary font-medium truncate max-w-[200px]">
            {media.items[0].filename}
          </span>
          <Button
            variant={downloadSuccessItem === media.items[0].id ? "secondary" : "primary"}
            size="md"
            onClick={() => handleDownloadItem(media.items[0])}
            isLoading={downloadingItemId === media.items[0].id}
            className="shadow-sm font-bold text-xs sm:text-sm px-6 py-2.5"
          >
            {downloadSuccessItem === media.items[0].id ? (
              <>
                <CheckCircle2 className="w-4 h-4 mr-1.5 text-status-success" />
                <span>Yuklandi!</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-1.5 stroke-[2.5]" />
                <span>
                  {media.items[0].type === "video"
                    ? dict.downloader.downloadVideo
                    : dict.downloader.downloadImage}
                </span>
              </>
            )}
          </Button>
        </div>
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
            className="text-xs font-bold"
          >
            <Archive className="w-3.5 h-3.5 mr-1.5" />
            <span>{isCreatingZip ? dict.downloader.preparingZip : dict.downloader.downloadAllZip}</span>
          </Button>
        </div>
      )}

      {/* Items Grid / Compact List */}
      <div className={`mt-5 ${isCarousel ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : "flex flex-col items-center"}`}>
        {media.items.map((item, idx) => (
          <div
            key={item.id}
            className={`flex flex-col items-center bg-surface border border-border rounded-md p-3 w-full ${
              !isCarousel ? "max-w-md" : ""
            }`}
          >
            {/* Thumbnail Preview - Responsive & Limited Max-Height so buttons are never pushed offscreen */}
            <div className="relative w-full max-h-[340px] sm:max-h-[380px] rounded-sm overflow-hidden bg-zinc-950 flex items-center justify-center">
              {item.thumbnailUrl ? (
                <img
                  src={item.thumbnailUrl}
                  alt={item.filename}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto max-h-[340px] sm:max-h-[380px] object-contain"
                />
              ) : (
                <div className="text-white/40 p-12">
                  {item.type === "video" ? <Film className="w-12 h-12" /> : <ImageIcon className="w-12 h-12" />}
                </div>
              )}

              {/* Type Badge */}
              <div className="absolute top-2 left-2 px-2 py-1 bg-black/70 backdrop-blur-md rounded-sm text-[10px] font-semibold text-white flex items-center gap-1">
                {item.type === "video" ? <Film className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                <span className="uppercase">{item.type}</span>
              </div>

              {/* Item number badge if carousel */}
              {isCarousel && (
                <div className="absolute top-2 right-2 px-2 py-0.5 bg-black/70 rounded-sm text-[11px] text-white font-medium">
                  #{idx + 1}
                </div>
              )}
            </div>

            {/* Bottom Download CTA */}
            <div className="w-full mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-textSecondary truncate max-w-[150px]">
                {item.filename}
              </span>

              <Button
                variant={downloadSuccessItem === item.id ? "secondary" : "primary"}
                size="sm"
                onClick={() => handleDownloadItem(item)}
                isLoading={downloadingItemId === item.id}
                className="text-xs font-semibold px-4"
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
