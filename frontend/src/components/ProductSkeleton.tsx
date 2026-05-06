import { Skeleton } from "@/components/ui/skeleton";

export default function ProductSkeleton() {
  return (
    <div className="group relative">
      <div className="relative aspect-[3/4] bg-muted overflow-hidden mb-4">
        <Skeleton className="w-full h-full rounded-none" />
      </div>

      <div className="space-y-3">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/4" />
      </div>
    </div>
  );
}
