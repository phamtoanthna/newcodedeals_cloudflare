import React from 'react';

export interface ResponsiveImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  className?: string;
  priority?: boolean;
}

/**
 * Renders pre-generated R2 responsive WebP variants (`-480w.webp`, `-960w.webp`, `-1600w.webp`)
 * when the image follows the R2 variant naming convention, falling back cleanly to `src`.
 */
export function ResponsiveImage({
  src,
  alt,
  width,
  height,
  sizes,
  className,
  priority = false,
}: ResponsiveImageProps) {
  const isR2Variant = /-original\.webp$/i.test(src);
  const srcSet = isR2Variant
    ? [
        `${src.replace(/-original\.webp$/i, '-480w.webp')} 480w`,
        `${src.replace(/-original\.webp$/i, '-960w.webp')} 960w`,
        `${src.replace(/-original\.webp$/i, '-1600w.webp')} 1600w`,
      ].join(', ')
    : undefined;

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      className={className}
    />
  );
}
