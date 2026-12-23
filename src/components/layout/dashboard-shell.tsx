"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardCheck,
  Compass,
  CreditCard,
  Heart,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Package,
  PlusCircle,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";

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
  roleLabel: string;
  accentClass: string;
  icon: LucideIcon;
};

const NAV_BY_ROLE: Record<DashboardRole, NavGroup> = {
  buyer: {
    workspace: "Buyer workspace",
    roleLabel: "Buyer",
    summary: "Track orders, saved products, and recommendations.",
    accentClass: "bg-mint/15 text-mint",
    icon: ShoppingBag,
    items: [
      { label: "Overview", href: "/account", icon: LayoutDashboard },
      { label: "My orders", href: "/buyer/orders", icon: Package },
      { label: "Cart", href: "/cart", icon: ShoppingCart },
      { label: "Wishlist", href: "/account/wishlist", icon: Heart },
      { label: "Insights", href: "/account/insights", icon: TrendingUp },
      { label: "Become a seller", href: "/seller/apply", icon: Store },
      { label: "Explore products", href: "/explore", icon: Compass },
      { label: "AI Assistant", href: "/assistant", icon: Sparkles },
    ],
  },
  seller: {
    workspace: "Seller workspace",
    roleLabel: "Seller",
    summary: "Manage products, orders, and storefront performance.",
    accentClass: "bg-amber/15 text-amber",
    icon: Store,
    items: [
      { label: "Overview", href: "/seller", icon: LayoutDashboard },
      { label: "Add product", href: "/seller/products/new", icon: PlusCircle },
      { label: "Orders", href: "/seller/orders", icon: ShoppingBag },
      { label: "Analytics", href: "/seller/analytics", icon: BarChart3 },
      { label: "Store application", href: "/seller/apply", icon: Store },
      { label: "Account", href: "/account", icon: Settings },
    ],
  },
  admin: {
    workspace: "Admin console",
    roleLabel: "Admin",
    summary: "Monitor platform activity and review marketplace operations.",
    accentClass: "bg-violet-soft text-primary",
    icon: Shield,
    items: [
      { label: "Analytics", href: "/admin/analytics", icon: TrendingUp },
      { label: "User Management", href: "/admin/users", icon: Users },
      { label: "Applications", href: "/admin/applications", icon: ClipboardCheck },
      { label: "Products", href: "/admin/products", icon: Package },
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
      { label: "Payments", href: "/admin/payments", icon: CreditCard },
      { label: "Reviews", href: "/admin/reviews", icon: MessageSquare },
      { label: "Account", href: "/account", icon: Settings },
    ],
  },
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/account") return pathname === "/account";
  if (href === "/seller") return pathname === "/seller";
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
  const { user, signOut } = useSession();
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
            key={`${item.href}-${item.label}`}
            href={item.href}
            aria-current={active ? "page" : undefined}
            {...(mobile ? { onClick: () => setMenuOpen(false) } : {})}
            className={[
              "inline-flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
              active
                ? "bg-primary-soft font-semibold text-primary"
                : "font-medium text-muted-foreground hover:bg-muted-surface hover:text-ink",
            ].join(" ")}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const RoleIcon = group.icon;

  return (
    <div className="dashboard-shell py-6 md:py-10">
      <div className="mb-4 flex items-center justify-between gap-4 lg:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <div className={["flex size-9 shrink-0 items-center justify-center rounded-lg", group.accentClass].join(" ")}>
            <RoleIcon className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink truncate">{group.workspace}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.name ?? "Signed in"}</p>
          </div>
        </div>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-muted-surface"
          aria-label={menuOpen ? "Close workspace menu" : "Open workspace menu"}
          aria-expanded={menuOpen}
          aria-controls="dashboard-mobile-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
          <span>{menuOpen ? "Close" : "Menu"}</span>
        </button>
      </div>

      {menuOpen ? (
        <div
          id="dashboard-mobile-nav"
          className="mb-6 rounded-xl border border-line bg-surface p-3 shadow-sm lg:hidden"
        >
          {renderNav(true)}
          <div className="mt-2 border-t border-line pt-2">
            <Button type="button" variant="ghost" size="sm" className="w-full justify-start text-muted-foreground hover:text-ink" onClick={() => { setMenuOpen(false); void signOut(); }}>
              Sign out
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center gap-3 px-2 pb-4">
              <div className={["flex size-10 shrink-0 items-center justify-center rounded-xl", group.accentClass].join(" ")}>
                <RoleIcon className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{group.workspace}</p>
                <p className="text-xs text-muted-foreground">{group.roleLabel} account</p>
              </div>
            </div>

            <div className="border-t border-line px-2 py-4">
              <p className="truncate text-sm font-semibold text-ink">{user?.name ?? "Signed in"}</p>
              <p className="truncate text-xs text-muted-foreground mt-0.5">{user?.email ?? ""}</p>
            </div>

            <div className="border-t border-line pt-4">{renderNav(false)}</div>

            <div className="mt-4 border-t border-line pt-4 px-1">
              <Button type="button" variant="ghost" size="sm" className="w-full justify-start text-muted-foreground hover:text-ink" onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>

            <p className="mt-4 border-t border-line px-3 pt-4 text-xs leading-relaxed text-muted-foreground">
              {group.summary}
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
                <h1 className="mt-2 text-title text-ink">{title}</h1>
                {description ? (
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
                ) : null}
              </div>
              {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
            </div>
          </div>

          <div className="mt-6 space-y-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
