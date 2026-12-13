import { safeImageUrl } from '@agentivity-labs/sdk-react';

/** A photo: a store's product image (shown whole) or one of the app's own photos (cover). Grey when it cannot load. */
export function Img({ src, w, h, cover, className = '' }: { src?: string; w: string | number; h: string | number; cover?: boolean; className?: string }) {
  const url = src?.startsWith('/') ? src : safeImageUrl(src ?? '');
  return (
    <div className={`img ${cover ? 'cover' : ''} ${url ? '' : 'miss'} ${className}`} style={{ width: w, height: h }}>
      {url && <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => e.currentTarget.parentElement?.classList.add('miss')} />}
    </div>
  );
}
