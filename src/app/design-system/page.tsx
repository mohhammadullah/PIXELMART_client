import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { brand } from "@/lib/tokens";

export const metadata: Metadata = {
  title: "Design system — PixelMart",
  description: "The living reference for PixelMart colour, type and component foundations.",
};

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-line py-12">
      <div className="grid gap-8 md:grid-cols-[minmax(0,16rem)_1fr]">
        <div>
          <h2 className="text-xl">{title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{note}</p>
        </div>
        <div>{children}</div>
      </div>
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <div className="page-shell py-16">
      <header>
        <p className="eyebrow">Living reference</p>
        <h1 className="mt-4 text-title">PixelMart design system</h1>
        <p className="measure mt-4 text-muted-foreground">
          These are the foundations Phase 1 ships: one palette, one type system and a small
          set of accessible components. Everything here is the thing itself, not a mock of
          an upcoming feature.
        </p>
      </header>

      <Section title="Colour" note="Each role has one job. Primary is action, mint is confirmation.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(brand.colors).map(([name, value]) => (
            <div key={name} className="rounded-lg border border-line bg-surface p-3">
              <div className="h-12 rounded-md border border-line" style={{ backgroundColor: value }} />
              <p className="mt-3 text-sm font-medium">{name}</p>
              <p className="font-mono text-xs text-muted-foreground">{value}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type" note="Editorial display, quiet reading, tabular numbers for prices.">
        <div className="flex flex-col gap-6">
          <p className="font-display text-title">Aa — The quick brown fox</p>
          <p className="text-base text-muted-foreground">
            Body copy at sixteen pixels, set at a readable measure with one and a half line height.
          </p>
          <div className="flex flex-wrap gap-4 text-sm">
            <Badge>Default badge</Badge>
            <Badge variant="success">Verified</Badge>
            <Badge variant="warning">Pending</Badge>
            <Badge variant="outline">Neutral</Badge>
          </div>
        </div>
      </Section>

      <Section title="Controls" note="Real buttons and labelled fields with visible focus.">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap gap-3">
            <Button>Primary action</Button>
            <Button variant="outline">Secondary</Button>
            <Button variant="ghost">Quiet</Button>
            <Button variant="destructive">Destructive</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="ds-email" className="text-sm font-medium">
                Email address
              </label>
              <Input id="ds-email" type="email" autoComplete="email" placeholder="you@example.com" />
              <p className="text-xs text-muted-foreground">We never share your address.</p>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="ds-search" className="text-sm font-medium">
                Search products
              </label>
              <Input id="ds-search" type="search" placeholder="Search by name or tag" />
              <p className="text-xs text-muted-foreground">Filters arrive in Phase 6.</p>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Surfaces" note="Cards are quiet containers. No shadows, no nested cards.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Card title</CardTitle>
              <CardDescription>Supporting line in secondary text.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Body content sits here.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Dashboard shell</CardTitle>
              <CardDescription>Navigation is persistent; content carries the colour.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                <div className="w-24 shrink-0 rounded-md border border-line p-2 text-xs text-muted-foreground">
                  Rail
                </div>
                <div className="flex-1 rounded-md border border-line p-4 text-xs text-muted-foreground">
                  Workspace
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </Section>
    </div>
  );
}
