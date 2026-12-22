"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardCheck,
  Compass,
  Heart,
  LayoutDashboard,
  Menu,
  Package,
  PlusCircle,
  Settings,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import { useSession } from "@/components/auth/session-provider";

export type DashboardRole = "buyer" | "seller" | "admin";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

type NavGroup = {
  workspace: string;
  summary: string;
  items: NavItem[];
};

const NAV_BY_ROLE: Record<DashboardRole, NavGroup> = {
  buyer: {
    workspace: "Buyer workspace",
    summary: "Your library, orders, and discoveries.",
    items: [
      { label: "Overview", href: "/account", icon: LayoutDashboard },
      { label: "Wishlist", href: "/account/wishlist", icon: Heart },
      { label: "Insights", href: "/account/insights", icon: TrendingUp },
      { label: "My orders", href: "/buyer/orders", icon: Package },
      { label: "Explore", href: "/explore", icon: Compass },
      { label: "AI Assistant", href: "/assistant", icon: Sparkles },
    ],
  },
  seller: {
    workspace: "Seller workspace",
    summary: "Manage listings, orders, and storefront.",
    items: [
      { label: "Overview", href: "/seller", icon: LayoutDashboard },
      { label: "Add product", href: "/seller/products/new", icon: PlusCircle },
      { label: "Seller orders", href: "/seller/orders", icon: Package },
      { label: "Analytics", href: "/seller/analytics", icon: TrendingUp },
      { label: "Store application", href: "/seller/apply", icon: Store },
      { label: "Account", href: "/account", icon: Settings },
    ],
  },
  admin: {
    workspace: "Admin console",
    summary: "Moderation, users, and platform activity.",
    items: [
      { label: "Applications", href: "/admin/applications", icon: ClipboardCheck },
      { label: "Product moderation", href: "/admin/products", icon: Package },
      { label: "User management", href: "/admin/users", icon: Users },
      { label: "Analytics", href: "/admin/analytics", icon: TrendingUp },
      { label: "Account", href: "/account", icon: Settings },
    ],
  },
};

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

type DashboardShellProps = {
  role: DashboardRole;
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export function DashboardShell({
  role,
  title,
  eyebrow,
  description,
  actions,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const { user } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const group = NAV_BY_ROLE[role];

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    if (menuOpen) setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const renderNav = (mobile: boolean) => (
    <nav
      aria-label={mobile ? "Workspace navigation (mobile)" : "Workspace navigation"}
      className={mobile ? "grid gap-1" : "flex flex-col gap-1"}
    >
      {group.items.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            {...(mobile ? { onClick: () => setMenuOpen(false) } : {})}
            className={[
              "inline-flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
              active
                ? "bg-primary-soft font-semibold text-primary"
                : "font-medium text-muted hover:bg-muted-surface hover:text-ink",
            ].join(" ")}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="dashboard-shell py-8 md:py-12">
      <div className="mb-6 flex items-center justify-between gap-4 lg:hidden">
        <span className="text-sm font-semibold text-ink">{group.workspace}</span>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-muted-surface"
          aria-label={menuOpen ? "Close workspace menu" : "Open workspace menu"}
          aria-expanded={menuOpen}
          aria-controls="dashboard-mobile-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
          <span>{menuOpen ? "Close menu" : "Workspace menu"}</span>
        </button>
      </div>

      {menuOpen ? (
        <div
          id="dashboard-mobile-nav"
          className="mb-8 rounded-xl border border-line bg-surface p-4 shadow-sm lg:hidden"
        >
          {renderNav(true)}
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-10">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {group.workspace}
              </p>
              <div className="mt-3 border-t border-line pt-3">
                <p className="truncate px-3 text-sm font-semibold text-ink">
                  {user?.name ?? "Signed in"}
                </p>
                <p className="truncate px-3 text-xs text-muted-foreground">
                  {user?.email ?? ""}
                </p>
              </div>
              <div className="mt-4">{renderNav(false)}</div>
              <p className="mt-4 border-t border-line px-3 pt-4 text-xs text-muted-foreground">
                {group.summary}
              </p>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
            <div className="min-w-0">
              {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
              <h1 className="mt-2 text-title">{title}</h1>
              {description ? (
                <p className="mt-2 max-w-prose text-sm text-muted-foreground">{description}</p>
              ) : null}
            </div>
            {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
          </div>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
