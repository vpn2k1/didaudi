import { ExploreView } from '@/components/ExploreView';
import { Hero } from '@/components/Hero';
import { IntentGrid } from '@/components/IntentGrid';
import { INTENTS } from '@/lib/intents';
import { brand } from '@/config/brand';
import type { Photo } from '@/lib/types';
import { api, readExploreQuery } from '@/lib/server';

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = readExploreQuery(await searchParams);
  const client = api();
  const [meta, provinces, initial, intentPhotos] = await Promise.all([client.meta(), client.provinces(), client.search({ ...query, limit: 24 }), client.photos(INTENTS.map((i) => i.photoSlug)).catch((): Record<string, Photo> => ({}))]);
  const withData = provinces.filter((p) => p.placeCount > 0);
  const totalPlaces = withData.reduce((n, p) => n + p.placeCount, 0);

  return (
    <>
      <Hero
        eyebrow="Khám phá Việt Nam"
        title={
          <>
            Hôm nay bạn muốn <span className="bg-gradient-to-r from-gold-300 to-gold-100 bg-clip-text text-transparent">đi đâu?</span>
          </>
        }
        subtitle={`${brand.description} Chọn nhu cầu để nhận gợi ý riêng trên bản đồ.`}
        stats={[
          { label: 'Địa điểm', value: totalPlaces },
          { label: 'Tỉnh/thành có dữ liệu', value: `${withData.length}/${provinces.length}` },
        ]}
      >
      </Hero>
      <div className="mx-auto -mt-8 max-w-7xl px-4">
        <form action="/goi-y/du-lich" className="relative z-10 grid gap-3 rounded-2xl bg-white p-4 shadow-xl ring-1 ring-black/5 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <label className="text-xs font-semibold text-slate-500">Xuất phát<input name="from" placeholder="Vị trí của bạn" className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900" /></label>
          <label className="hidden text-xs font-semibold text-slate-500 md:block">Ngày đi<input name="date" type="date" className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900" /></label>
          <label className="text-xs font-semibold text-slate-500">Nhóm<input name="group" placeholder="2 người" className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900" /></label>
          <button className="rounded-xl bg-gold-400 px-6 py-2.5 text-sm font-bold text-brand-900 hover:bg-gold-300">Gợi ý cho tôi</button>
        </form>
        <section className="mt-8">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Đẹp mùa này</h2>
          <div className="mt-4">
            <IntentGrid photos={intentPhotos} />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-500">Hoặc khám phá theo tỉnh:</span>
            {withData.map((p) => (
              <a key={p.slug} href={`/${p.slug}`} className="rounded-full bg-slate-100 px-3.5 py-1.5 font-medium ring-1 ring-slate-200 transition hover:bg-brand-900 hover:text-white">
                {p.name} <span className="text-xs opacity-70">{p.placeCount}</span>
              </a>
            ))}
          </div>
        </section>
      </div>
      <ExploreView meta={meta} provinces={provinces} province={null} initial={initial} initialQuery={query} />
    </>
  );
}
