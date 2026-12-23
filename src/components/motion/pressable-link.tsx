"use client";

import { motion, useReducedMotion } from "framer-motion";

import { Button } from "@/components/ui/button";

type PressableLinkProps = {
  href: string;
  children: React.ReactNode;
  variant?: "default" | "outline" | "ghost" | "link";
  size?: "default" | "lg";
  className?: string;
};

/**
 * Framer Motion foundation: a real link with a pressed state.
 * No opacity-0-at-rest entrance, no hover scaling, no reduced-motion violation.
 */
export function PressableLink({
  href,
  children,
  variant = "default",
  size = "default",
  className,
}: PressableLinkProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="inline-flex"
      {...(reduceMotion ? {} : { whileTap: { scale: 0.98 } })}
      transition={{ duration: 0.12 }}
    >
      <Button asChild variant={variant} size={size} className={className}>
        <a href={href}>{children}</a>
      </Button>
    </motion.div>
  );
}
