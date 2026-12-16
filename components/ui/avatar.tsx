import { cn } from "@/lib/cn";

const tones = [
  "bg-[#eadfce] text-[#5b4631]",
  "bg-[#dce6dc] text-[#34503a]",
  "bg-[#e4dfeb] text-[#4d3f62]",
  "bg-[#f0dfd5] text-[#6d3d2b]",
  "bg-[#dde5ec] text-[#2f4c62]",
];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({
  name,
  size = "md",
  className,
  decorative = false,
}: {
  name: string;
  size?: "sm" | "md";
  className?: string;
  decorative?: boolean;
}) {
  const tone = tones[name.length % tones.length];
  return (
    <span
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-control font-semibold leading-none",
        size === "sm" ? "size-7 text-[11px]" : "size-9 text-xs",
        tone,
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
