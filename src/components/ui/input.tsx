import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-charcoal placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-charcoal placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
