import React from "react";

export function StoreHeaderSkeleton() {
  return (
    <div className="border-b hairline-border bg-[var(--surface)] backdrop-blur-xl">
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
    <div className="cyber-product-card relative flex flex-col overflow-hidden rounded-2xl">
      <div className="cyber-skeleton aspect-[16/10] w-full" />
      <div className="p-2.5 sm:p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="cyber-skeleton h-4 w-14 rounded-md" />
          <div className="cyber-skeleton h-4 w-16 rounded-full" />
        </div>
        <div className="space-y-1.5">
          <div className="cyber-skeleton h-3.5 w-full rounded" />
          <div className="cyber-skeleton h-3.5 w-3/4 rounded" />
        </div>
        <div className="cyber-skeleton h-5 w-28 rounded-md" />
        <div className="cyber-spec-hud grid grid-cols-[minmax(0,1fr)_auto] gap-1.5 rounded-xl p-1.5">
          <div className="cyber-skeleton h-6 rounded-lg" />
          <div className="cyber-skeleton h-6 w-12 rounded-lg" />
          <div className="cyber-skeleton h-6 rounded-lg" />
          <div className="cyber-skeleton h-6 w-12 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function BlogCardSkeleton() {
  return (
    <div className="liquid-glass flex flex-col overflow-hidden rounded-2xl">
      <div className="cyber-skeleton aspect-[16/9] w-full" />
      <div className="p-3 sm:p-3.5 space-y-2.5">
        <div className="space-y-1.5">
          <div className="cyber-skeleton h-4 w-full rounded" />
          <div className="cyber-skeleton h-4 w-4/5 rounded" />
        </div>
        <div className="space-y-1">
          <div className="cyber-skeleton h-3 w-full rounded" />
          <div className="cyber-skeleton h-3 w-2/3 rounded" />
        </div>
        <div className="flex items-center justify-between border-t hairline-border pt-2.5">
          <div className="cyber-skeleton h-3 w-20 rounded" />
          <div className="cyber-skeleton h-7 w-7 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function HomePageSkeleton({ hideHeader = false }: { hideHeader?: boolean } = {}) {
  return (
    <div className={hideHeader ? "flex-1 flex flex-col" : "min-h-screen flex flex-col"}>
      {!hideHeader && <StoreHeaderSkeleton />}
      <main className="mx-auto max-w-7xl w-full px-2.5 sm:px-6 pt-5 sm:pt-8 pb-6 space-y-8">
        <div className="hud-frame hud-chamfer hud-focal p-4 sm:p-7 lg:p-9 grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5 space-y-4">
            <div className="cyber-skeleton h-7 w-40 rounded-md" />
            <div className="cyber-skeleton h-12 w-full rounded-xl" />
            <div className="cyber-skeleton h-12 w-4/5 rounded-xl" />
            <div className="cyber-skeleton h-4 w-full rounded" />
            <div className="cyber-skeleton h-4 w-3/4 rounded" />
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <div className="cyber-skeleton h-11 w-full sm:w-44 rounded-xl" />
              <div className="cyber-skeleton h-11 w-full sm:w-36 rounded-xl" />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-3">
            <div className="cyber-skeleton aspect-[16/10] w-full rounded-2xl" />
            <div className="grid grid-cols-2 gap-2.5">
              <div className="cyber-skeleton h-14 rounded-xl" />
              <div className="cyber-skeleton h-14 rounded-xl" />
              <div className="cyber-skeleton h-14 rounded-xl" />
              <div className="cyber-skeleton h-14 rounded-xl" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <LaptopCardSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  );
}

export function CatalogPageSkeleton({ hideHeader = false }: { hideHeader?: boolean } = {}) {
  return (
    <div className={hideHeader ? "flex-1 flex flex-col" : "min-h-screen flex flex-col"}>
      {!hideHeader && <StoreHeaderSkeleton />}
      <main className="mx-auto max-w-7xl w-full px-3 sm:px-6 py-6 space-y-6">
        <div className="cyber-skeleton h-9 w-64 rounded-xl" />
        <div className="liquid-glass rounded-2xl p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="cyber-skeleton h-10 rounded-xl" />
          <div className="cyber-skeleton h-10 rounded-xl" />
          <div className="cyber-skeleton h-10 rounded-xl" />
          <div className="cyber-skeleton h-10 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <LaptopCardSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  );
}

export function BlogPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeaderSkeleton />
      <main className="mx-auto max-w-7xl w-full px-3 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="liquid-glass hud-chamfer p-5 sm:p-7 space-y-4">
          <div className="cyber-skeleton h-5 w-40 rounded-full" />
          <div className="cyber-skeleton h-9 w-2/3 rounded-xl" />
          <div className="cyber-skeleton h-4 w-1/2 rounded" />
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <BlogCardSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  );
}

export function LaptopDetailSkeleton({ hideHeader = false }: { hideHeader?: boolean } = {}) {
  return (
    <div className={hideHeader ? "flex-1 flex flex-col" : "min-h-screen flex flex-col"}>
      {!hideHeader && <StoreHeaderSkeleton />}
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

export function TestSectionSkeleton() {
  return (
    <div className="space-y-5">
      <div className="hud-frame hud-chamfer p-5 sm:p-7 space-y-4">
        <div className="cyber-skeleton h-6 w-64 rounded-full" />
        <div className="cyber-skeleton h-9 w-3/4 rounded-xl" />
        <div className="cyber-skeleton h-4 w-2/3 rounded" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="hud-frame hud-chamfer p-5 space-y-3">
            <div className="flex justify-between items-center">
              <div className="cyber-skeleton h-11 w-11 rounded-2xl" />
              <div className="cyber-skeleton h-6 w-20 rounded-full" />
            </div>
            <div className="cyber-skeleton h-5 w-2/3 rounded" />
            <div className="cyber-skeleton h-12 w-full rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
