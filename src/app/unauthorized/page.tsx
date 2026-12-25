import { PressableLink } from "@/components/motion/pressable-link";

export const metadata = {
  title: "Unauthorized — PixelMart",
  description: "You do not have access to this PixelMart resource.",
};

export default function UnauthorizedPage() {
  return (
    <div className="page-shell py-16">
      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8">
        <p className="eyebrow">Access denied</p>
        <h1 className="mt-3 text-title">You are not authorized</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          This page or action requires a different account role or ownership of the resource.
          PixelMart enforces role and ownership checks on the server using your verified session.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          If you are signed in with the wrong account, sign out and use the account that owns the
          resource. If you believe this is an error, visit the contact page.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <PressableLink href="/account">Go to my dashboard</PressableLink>
          <PressableLink href="/sign-in" variant="outline">Sign in</PressableLink>
          <PressableLink href="/contact" variant="ghost">Contact support</PressableLink>
        </div>
      </div>
    </div>
  );
}
