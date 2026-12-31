import Link from 'next/link';
import { INTENTS } from '@/lib/intents';
import type { Photo } from '@/lib/types';
import { Icon } from './Icon';
import { PlaceImage } from './PlaceImage';

/** Các lựa chọn theo nhu cầu (frame N1): thẻ trắng có ảnh; mobile là danh sách ngang. */
export function IntentGrid({ province, photos = {} }: { province?: string; photos?: Record<string, Photo> }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
      {INTENTS.map((it) => {
        const photo = photos[it.photoSlug];
        return (
          <Link
            key={it.id}
            href={`/goi-y?intent=${it.id}${province ? `&province=${province}` : ''}`}
            className="group flex items-center gap-3 rounded-[20px] border border-line bg-surface p-3 text-ink transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-900/10 focus-visible:ring-4 focus-visible:ring-gold-400 lg:flex-col lg:items-stretch lg:gap-3.5 lg:p-4"
          >
            <div className="relative size-[72px] shrink-0 overflow-hidden rounded-xl lg:h-36 lg:w-full lg:rounded-2xl">
              <PlaceImage photo={photo} illustration={it.image} credit="none" className="absolute inset-0" />
              {photo && (
                <span
                  className="absolute bottom-1.5 right-1.5 hidden max-w-[85%] truncate rounded-full bg-black/45 px-2 py-0.5 text-[9px] text-white/85 backdrop-blur-sm lg:block"
                  title={`Ảnh: ${photo.author} · ${photo.license} · Wikimedia Commons`}
                >
                  © {photo.author} · {photo.license}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold tracking-tight lg:text-lg">{it.title}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-muted lg:text-sm">{it.description}</p>
              {photo && (
                <p className="mt-1 truncate text-[10px] text-muted lg:hidden">
                  Ảnh: © {photo.author} · {photo.license}
                </p>
              )}
              <span className="mt-2 hidden items-center gap-1 text-sm font-bold text-brand-700 transition group-hover:gap-2 lg:inline-flex">
                {it.cta}
                <Icon name="chevron" className="size-4" />
              </span>
            </div>
            <Icon name="chevron" className="size-5 shrink-0 text-brand-700 lg:hidden" />
          </Link>
        );
      })}
    </div>
  );
}
