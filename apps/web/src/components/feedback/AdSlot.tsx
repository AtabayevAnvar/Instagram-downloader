import React from "react";

interface AdSlotProps {
  slotId: string;
  className?: string;
}

export const AdSlot: React.FC<AdSlotProps> = ({ slotId, className = "" }) => {
  const isAdsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === "true";

  if (!isAdsEnabled) {
    return null;
  }

  return (
    <div
      className={`w-full max-w-container mx-auto my-6 p-4 border border-dashed border-border rounded-md bg-surface text-center ${className}`}
      data-ad-slot={slotId}
    >
      <span className="text-[10px] tracking-wider uppercase text-textSecondary/60 font-semibold block mb-1">
        Reklama
      </span>
      <div className="h-20 sm:h-24 flex items-center justify-center text-xs text-textSecondary bg-white border border-border rounded-sm">
        Responsive Ad Unit ({slotId})
      </div>
    </div>
  );
};
