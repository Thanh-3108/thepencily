import React, { useEffect, useState } from 'react';
import { PdfRegionRef } from '../types/sat';
import { renderPdfRegionToDataUrl } from '../utils/localDb';

interface PdfCropImageProps {
  region: PdfRegionRef;
  alt: string;
  scale?: number;
  className?: string;
  onLoadedUrl?: (url: string) => void;
  onClick?: (url: string) => void;
}

export const PdfCropImage: React.FC<PdfCropImageProps> = ({
  region,
  alt,
  scale = 2.2,
  className = 'w-full object-contain rounded',
  onLoadedUrl,
  onClick,
}) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const regionKey = `${region.pdfId}:${region.pageNumber}:${region.x}:${region.y}:${region.w}:${region.h}:${scale}`;

  useEffect(() => {
    let active = true;
    setFailed(false);
    void renderPdfRegionToDataUrl(region, scale).then((url) => {
      if (!active) return;
      if (url) {
        setDataUrl(url);
        onLoadedUrl?.(url);
      } else {
        setFailed(true);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionKey]);

  if (failed) {
    return (
      <div className="text-xs text-[#64748B] italic py-2">
        Source PDF page {region.pageNumber} unavailable in local cache. Re-import PDF to view visual crop.
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        aria-label="Rendering visual region"
        className="w-full h-16 rounded bg-[#F1F5F9] animate-pulse"
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onClick={onClick ? () => onClick(dataUrl) : undefined}
      className={className}
    />
  );
};

interface PdfRegionStackProps {
  regions: PdfRegionRef[];
  altPrefix: string;
  scale?: number;
  className?: string;
  onZoom?: (url: string) => void;
}

export const PdfRegionStack: React.FC<PdfRegionStackProps> = ({
  regions,
  altPrefix,
  scale = 2.2,
  className = 'w-full object-contain rounded',
  onZoom,
}) => {
  return (
    <div className="space-y-2">
      {regions.map((region, idx) => (
        <PdfCropImage
          key={`${region.pdfId}-${region.pageNumber}-${idx}-${region.y}`}
          region={region}
          alt={`${altPrefix}${regions.length > 1 ? ` (part ${idx + 1})` : ''}`}
          scale={scale}
          className={`${className}${onZoom ? ' cursor-zoom-in' : ''}`}
          onClick={onZoom}
        />
      ))}
    </div>
  );
};
