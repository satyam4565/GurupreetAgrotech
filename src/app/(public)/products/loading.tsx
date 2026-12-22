import { Skeleton } from "@/components/ui/states";

export default function ProductsLoading() {
  return (
    <>
      <div className="bg-forest-900 py-14 md:py-20">
        <div className="container-page space-y-4">
          <Skeleton className="h-4 w-32 opacity-20" />
          <Skeleton className="h-10 w-80 max-w-full opacity-20" />
          <Skeleton className="h-5 w-96 max-w-full opacity-20" />
        </div>
      </div>
      <section className="container-page py-10 md:py-14">
        <Skeleton className="h-14 w-full rounded-full" />
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-line bg-paper p-2 shadow-card">
              <Skeleton className="aspect-[4/3] w-full rounded-xl" />
              <div className="space-y-2.5 p-3.5">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
