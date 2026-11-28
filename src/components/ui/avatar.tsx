import * as React from "react";
import { cn, getInitials } from "@/lib/utils";

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string | null;
  alt?: string;
  firstName?: string;
  lastName?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}

const sizeMap = {
  xs: "h-6 w-6 text-xs",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
};

function Avatar({
  src,
  alt,
  firstName = "?",
  lastName = "",
  size = "md",
  className,
  ...props
}: AvatarProps) {
  const initials = getInitials(firstName, lastName || " ");
  const sizeClass = sizeMap[size];

  if (src) {
    return (
      <div
        className={cn(
          "relative rounded-full overflow-hidden shrink-0",
          sizeClass,
          className
        )}
        {...props}
      >
        <img
          src={src}
          alt={alt || `${firstName} ${lastName}`}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative rounded-full overflow-hidden shrink-0 gradient-primary flex items-center justify-center font-bold text-white select-none",
        sizeClass,
        className
      )}
      {...props}
    >
      {initials}
    </div>
  );
}

export { Avatar };
