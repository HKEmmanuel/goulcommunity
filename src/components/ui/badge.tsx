import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-tight transition-all select-none",
  {
    variants: {
      variant: {
        default: "bg-orange-50 text-orange-700 border border-orange-200/80 shadow-xs",
        primary: "bg-slate-900 text-white shadow-xs",
        secondary: "bg-blue-50 text-blue-700 border border-blue-200/70",
        success: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
        warning: "bg-amber-50 text-amber-800 border border-amber-200/80",
        error: "bg-rose-50 text-rose-700 border border-rose-200/80",
        outline: "border border-slate-200 text-slate-600 bg-white shadow-2xs",
        muted: "bg-slate-100 text-slate-600",
        verified: "bg-blue-50 text-blue-700 border border-blue-200/90 shadow-2xs",
        unverified: "bg-amber-50 text-amber-700 border border-amber-200/60",
        suspended: "bg-red-50 text-red-700 border border-red-200",
        draft: "bg-slate-100 text-slate-600 border border-slate-200",
        published: "bg-emerald-50 text-emerald-700 border border-emerald-200",
        withdrawn: "bg-rose-50 text-rose-700 border border-rose-200",
        gradient: "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs font-bold",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
