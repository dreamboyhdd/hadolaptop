import React from "react";

export function StoreHeaderSkeleton() {
  return (
    <div className="border-b border-[var(--border)] bg-[var(--surface)]/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="cyber-skeleton h-9 w-40 rounded-xl" />
        <div className="cyber-skeleton hidden md:block h-10 flex-1 max-w-md rounded-xl" />
        <div className="flex items-center gap-2">
          <div className="cyber-skeleton h-9 w-9 rounded-xl" />
          <div className="cyber-skeleton h-9 w-9 rounded-xl" />
          <div className="cyber-skeleton hidden md:block h-9 w-28 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function LaptopCardSkeleton() {
  return (
    <div className="hud-card hud-chamfer-sm flex flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
      <div className="cyber-skeleton aspect-[16/10] w-full" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between">
          <div className="cyber-skeleton h-3 w-16 rounded" />
          <div className="cyber-skeleton h-3 w-14 rounded" />
        </div>
        <div className="space-y-1.5">
          <div className="cyber-skeleton h-4 w-full rounded" />
          <div className="cyber-skeleton h-4 w-3/4 rounded" />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="cyber-skeleton h-6 rounded" />
          <div className="cyber-skeleton h-6 rounded" />
          <div className="cyber-skeleton h-6 rounded" />
          <div className="cyber-skeleton h-6 rounded" />
        </div>
        <div className="pt-2 border-t border-[var(--border)]/60 flex items-center justify-between">
          <div className="cyber-skeleton h-6 w-28 rounded" />
          <div className="cyber-skeleton h-8 w-20 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeaderSkeleton />
      <main className="mx-auto max-w-7xl w-full px-3 sm:px-6 py-6 space-y-8">
        <div className="hud-frame hud-chamfer p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="cyber-skeleton h-6 w-48 rounded-full" />
            <div className="cyber-skeleton h-10 w-5/6 rounded-xl" />
            <div className="cyber-skeleton h-4 w-full rounded" />
            <div className="cyber-skeleton h-4 w-2/3 rounded" />
            <div className="flex gap-3 pt-2">
              <div className="cyber-skeleton h-11 w-40 rounded-xl" />
              <div className="cyber-skeleton h-11 w-32 rounded-xl" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="cyber-skeleton aspect-video w-full rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <LaptopCardSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  );
}

export function CatalogPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeaderSkeleton />
      <main className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-8 space-y-6">
        <div className="cyber-skeleton h-9 w-64 rounded-xl" />
        <div className="hud-frame p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="cyber-skeleton h-10 rounded-xl" />
          <div className="cyber-skeleton h-10 rounded-xl" />
          <div className="cyber-skeleton h-10 rounded-xl" />
          <div className="cyber-skeleton h-10 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <LaptopCardSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  );
}

export function LaptopDetailSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeaderSkeleton />
      <main className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 space-y-6">
        <div className="space-y-2.5">
          <div className="cyber-skeleton h-4 w-56 rounded" />
          <div className="cyber-skeleton h-9 w-3/4 rounded-xl" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 hud-frame hud-chamfer p-4 space-y-3">
            <div className="cyber-skeleton aspect-[16/10] w-full rounded-xl" />
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="cyber-skeleton aspect-video rounded-lg" />
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 hud-frame hud-chamfer p-5 space-y-4">
            <div className="flex justify-between">
              <div className="cyber-skeleton h-5 w-36 rounded" />
              <div className="cyber-skeleton h-5 w-28 rounded-full" />
            </div>
            <div className="cyber-skeleton h-10 w-44 rounded-xl" />
            <div className="cyber-skeleton h-24 w-full rounded-xl" />
            <div className="cyber-skeleton h-12 w-full rounded-xl" />
            <div className="cyber-skeleton h-11 w-full rounded-xl" />
            <div className="grid grid-cols-2 gap-2">
              <div className="cyber-skeleton h-10 rounded-xl" />
              <div className="cyber-skeleton h-10 rounded-xl" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export function GenericPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeaderSkeleton />
      <main className="mx-auto max-w-5xl w-full px-4 py-10 space-y-6">
        <div className="cyber-skeleton h-8 w-64 rounded-xl" />
        <div className="hud-frame hud-chamfer p-6 space-y-4">
          <div className="cyber-skeleton h-6 w-1/2 rounded-lg" />
          <div className="cyber-skeleton h-32 w-full rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="cyber-skeleton h-11 rounded-xl" />
            <div className="cyber-skeleton h-11 rounded-xl" />
          </div>
          <div className="cyber-skeleton h-12 w-full rounded-xl" />
        </div>
      </main>
    </div>
  );
}
