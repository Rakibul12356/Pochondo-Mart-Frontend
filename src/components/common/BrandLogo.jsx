import pochondoIcon from '@/assets/pochondo-icon.png';
import pochondoWordmark from '@/assets/pochondo-wordmark.png';
import pochondoTagline from '@/assets/pochondo-tagline.png';
import { cn } from '@/utils/cn';

const SIZE_MAP = {
  sm: {
    icon: 'h-7 w-auto',
    wordmark: 'h-5 w-auto',
    tagline: 'h-2.5 w-auto',
    gap: 'gap-2',
  },
  md: {
    icon: 'h-9 w-auto',
    wordmark: 'h-6 w-auto',
    tagline: 'h-3 w-auto',
    gap: 'gap-2.5',
  },
  lg: {
    icon: 'h-11 w-auto',
    wordmark: 'h-7 w-auto',
    tagline: 'h-3.5 w-auto',
    gap: 'gap-3',
  },
};

export function BrandLogo({
  variant = 'horizontal',
  size = 'md',
  showTagline = false,
  className = '',
}) {
  const s = SIZE_MAP[size] || SIZE_MAP.md;

  if (variant === 'mark') {
    return (
      <img
        src={pochondoIcon}
        alt="Pochondo"
        className={cn('object-contain select-none shrink-0', s.icon, className)}
      />
    );
  }

  return (
    <div className={cn('inline-flex items-center select-none shrink-0', s.gap, className)}>
      <img
        src={pochondoIcon}
        alt=""
        aria-hidden="true"
        className={cn('object-contain shrink-0', s.icon)}
      />
      <div className="flex flex-col items-start">
        <img
          src={pochondoWordmark}
          alt="Pochondo"
          className={cn('object-contain', s.wordmark)}
        />
        {showTagline ? (
          <img
            src={pochondoTagline}
            alt="Shop Smart • Live Better"
            className={cn('mt-1 object-contain', s.tagline)}
          />
        ) : null}
      </div>
    </div>
  );
}

export default BrandLogo;
