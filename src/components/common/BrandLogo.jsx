import pochondoLogo from '@/assets/pochondo-logo.png';
import { cn } from '@/utils/cn';

export function BrandLogo({
  variant = 'full',
  className = '',
  imgClassName = 'h-9 w-auto',
  alt = 'Pochondo — Shop Smart • Live Better',
}) {
  if (variant === 'mark') {
    return (
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white font-extrabold text-base shadow-xs',
          className
        )}
        aria-label="Pochondo"
      >
        P
      </div>
    );
  }

  return (
    <img
      src={pochondoLogo}
      alt={alt}
      className={cn('object-contain select-none', imgClassName, className)}
    />
  );
}

export default BrandLogo;
