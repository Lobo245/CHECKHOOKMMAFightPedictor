import React, { useEffect, useState } from 'react';
import { FighterProfile } from '../types/mma';

interface FighterAvatarProps {
  fighter: Pick<FighterProfile, 'name' | 'imageUrl' | 'ufcProfileUrl' | 'isRetired'>;
  corner?: 'red' | 'blue' | 'neutral';
  size?: 'sm' | 'md' | 'lg' | 'hero';
  showLinkIcon?: boolean;
}

export const FighterAvatar: React.FC<FighterAvatarProps> = ({
  fighter,
  corner = 'neutral',
  size = 'md',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [fighter.imageUrl, fighter.name]);

  const initials = fighter.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const sizeClasses =
    size === 'hero'
      ? 'w-full aspect-square text-3xl'
      : size === 'lg'
      ? 'w-14 h-14 text-base'
      : size === 'sm'
      ? 'w-9 h-9 text-xs'
      : 'w-11 h-11 text-sm';

  const borderClasses =
    corner === 'red'
      ? 'border-[#ff3e3e]/60 bg-gradient-to-tr from-[#222222] to-[#111111]'
      : corner === 'blue'
      ? 'border-[#3b82f6]/60 bg-gradient-to-tr from-[#222222] to-[#111111]'
      : 'border-[#e2e8f0]/15 bg-gradient-to-tr from-[#222222] to-[#111111]';

  return (
    <div
      title={fighter.name}
      className={`relative border overflow-hidden flex items-center justify-center shrink-0 select-none ${sizeClasses} ${borderClasses}`}
    >
      {fighter.imageUrl && !imgError ? (
        <img
          src={fighter.imageUrl}
          alt={fighter.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center relative">
          {/* Subtle fighter silhouette + initials fallback */}
          <svg
            viewBox="0 0 48 48"
            className="w-full h-full absolute inset-0 opacity-20 text-[#e2e8f0]"
            fill="currentColor"
          >
            <circle cx="24" cy="15" r="8" />
            <path d="M8 44c0-9.5 7-16 16-16s16 6.5 16 16H8z" />
          </svg>
          <span className="relative z-10 font-display font-extrabold tracking-tight text-white">
            {initials}
          </span>
        </div>
      )}
    </div>
  );
};
