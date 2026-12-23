/** Thẻ trạng thái toàn trang (404, lỗi) theo frame N9/N10. */
export function StatusCard({ icon, title, children, actions, role }: { icon: React.ReactNode; title: string; children: React.ReactNode; actions: React.ReactNode; role?: 'alert' }) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12 md:py-20" role={role}>
      <div className="flex flex-col items-center gap-4 rounded-[20px] border border-line bg-surface px-6 py-8 text-center md:px-10 md:py-10">
        <span aria-hidden className="grid size-24 place-items-center rounded-full bg-brand-50 text-5xl">
          {icon}
        </span>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        <div className="text-muted">{children}</div>
        <div className="flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row">{actions}</div>
      </div>
    </div>
  );
}
