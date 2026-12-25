import { PressableLink } from "@/components/motion/pressable-link";

export default function NotFound() {
  return (
    <div className="page-shell py-16">
      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8">
        <p className="eyebrow">404 — Not found</p>
        <h1 className="mt-3 text-title">We could not find that page</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          The link may be outdated or the resource may no longer be available. The public catalog
          contains only approved products.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <PressableLink href="/">Back home</PressableLink>
          <PressableLink href="/explore" variant="outline">Explore products</PressableLink>
        </div>
      </div>
    </div>
  );
}
