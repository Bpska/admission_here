import { CheckCircle } from "lucide-react";

interface BlogTldrBoxProps {
  bullets?: string[];
}

export function BlogTldrBox({ bullets }: BlogTldrBoxProps) {
  if (!bullets || bullets.length === 0) return null;

  return (
    <div className="my-5 py-4 border-y border-border/80 space-y-2.5">
      <h3 className="font-extrabold text-sm uppercase tracking-wider text-foreground">
        Quick Facts
      </h3>

      <ul className="space-y-2">
        {bullets.map((bullet, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-foreground/90 leading-relaxed">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{bullet}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

