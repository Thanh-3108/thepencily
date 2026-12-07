import React, { useEffect, useState } from 'react';
import { PdfRegionRef } from '../types/sat';
import { renderPdfRegionToDataUrl } from '../utils/localDb';

interface PdfCropImageProps {
  region: PdfRegionRef;
  alt: string;
  scale?: number;
  className?: string;
  fallback?: React.ReactNode;
  onStatusChange?: (status: 'loading' | 'loaded' | 'failed') => void;
  onLoadedUrl?: (url: string) => void;
  onClick?: (url: string) => void;
}

export const PdfCropImage: React.FC<PdfCropImageProps> = ({
  region,
  alt,
  scale = 2.2,
  className = 'w-full object-contain rounded',
  fallback = null,
  onStatusChange,
  onLoadedUrl,
  onClick,
}) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const regionKey = `${region.pdfId}:${region.pageNumber}:${region.x}:${region.y}:${region.w}:${region.h}:${scale}`;

  useEffect(() => {
    let active = true;
    setFailed(false);
    setDataUrl(null);
    onStatusChange?.('loading');
    void renderPdfRegionToDataUrl(region, scale).then((url) => {
      if (!active) return;
      if (url) {
        setDataUrl(url);
        onStatusChange?.('loaded');
        onLoadedUrl?.(url);
      } else {
        setFailed(true);
        onStatusChange?.('failed');
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionKey]);

  if (failed) {
    return <>{fallback}</>;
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
  wrapperClassName?: string;
  fallback?: React.ReactNode;
  onZoom?: (url: string) => void;
}

export const PdfRegionStack: React.FC<PdfRegionStackProps> = ({
  regions,
  altPrefix,
  scale = 2.2,
  className = 'w-full object-contain rounded',
  wrapperClassName,
  fallback = null,
  onZoom,
}) => {
  const [failedIndices, setFailedIndices] = useState<Record<number, boolean>>({});
  const stackKey = regions
    .map((r) => `${r.pdfId}:${r.pageNumber}:${r.x}:${r.y}`)
    .join('|');

  useEffect(() => {
    setFailedIndices({});
  }, [stackKey]);

  const allFailed =
    regions.length === 0 ||
    regions.every((_, idx) => Boolean(failedIndices[idx]));

  if (allFailed) {
    return <>{fallback}</>;
  }

  const content = (
    <div className="space-y-2">
      {regions.map((region, idx) => (
        <PdfCropImage
          key={`${region.pdfId}-${region.pageNumber}-${idx}-${region.y}`}
          region={region}
          alt={`${altPrefix}${regions.length > 1 ? ` (part ${idx + 1})` : ''}`}
          scale={scale}
          className={`${className}${onZoom ? ' cursor-zoom-in' : ''}`}
          onClick={onZoom}
          onStatusChange={(status) => {
            setFailedIndices((prev) => {
              const isFailed = status === 'failed';
              if (Boolean(prev[idx]) === isFailed) return prev;
              return { ...prev, [idx]: isFailed };
            });
          }}
        />
      ))}
    </div>
  );

  return wrapperClassName ? <div className={wrapperClassName}>{content}</div> : content;
};
