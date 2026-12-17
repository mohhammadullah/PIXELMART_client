import { Logo } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="page-shell flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="max-w-sm text-sm text-muted-foreground">
            A curated marketplace for digital craft. Currently building the foundations.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          Phase 1 — Foundation &amp; Design System
        </p>
      </div>
    </footer>
  );
}
