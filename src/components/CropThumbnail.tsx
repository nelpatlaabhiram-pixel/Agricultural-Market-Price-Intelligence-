import { useState } from 'react';
import { Sprout } from 'lucide-react';
import { CROP_VISUALS } from '../data/cropVisuals';

interface CropThumbnailProps {
  cropId: string;
  cropName: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CropThumbnail({ cropId, cropName, size = 'md' }: CropThumbnailProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const visual = CROP_VISUALS[cropId] || {
    imagePath: null,
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-900',
    symbolColor: '#15803D',
  };

  const sizeClass =
    size === 'sm'
      ? 'w-11 h-11 rounded-lg'
      : size === 'lg'
      ? 'w-20 h-16 rounded-xl'
      : 'w-14 h-12 rounded-lg';

  if (visual.imagePath && !imgFailed) {
    return (
      <div className={`${sizeClass} overflow-hidden shrink-0 bg-slate-100 border border-slate-200`}>
        <img
          src={visual.imagePath}
          alt={cropName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${visual.accentBg} ${visual.accentText} border border-slate-200 shrink-0 flex items-center justify-center`}
      aria-label={cropName}
    >
      <Sprout className="w-6 h-6" style={{ color: visual.symbolColor }} strokeWidth={2} />
    </div>
  );
}
