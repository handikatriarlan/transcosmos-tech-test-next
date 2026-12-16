import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const fieldBaseClass =
  "w-full min-h-11 rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors duration-150 hover:border-ink-soft/50 focus-visible:border-accent aria-[invalid=true]:border-danger disabled:cursor-not-allowed disabled:opacity-60";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBaseClass, className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBaseClass, "min-h-28 resize-y leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldBaseClass, "cursor-pointer pr-9", className)} {...props}>
      {children}
    </select>
  );
}
