import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface LaunchDisabledControlProps {
  children: ReactNode;
  message: string;
  className?: string;
}

export function LaunchDisabledControl({
  children,
  message,
  className,
}: LaunchDisabledControlProps) {
  const tooltipId = useId();

  return (
    <span
      className={cn(
        "group relative inline-flex max-w-full cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
        className,
      )}
      tabIndex={0}
      aria-describedby={tooltipId}
    >
      {children}
      <span
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none invisible absolute left-0 top-full z-50 mt-2 w-max max-w-72 rounded-md bg-slate-950 px-3 py-2 text-left text-xs font-medium leading-5 text-white opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100"
      >
        {message}
      </span>
    </span>
  );
}
