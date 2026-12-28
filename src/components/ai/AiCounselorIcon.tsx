"use client";

export function AiCounselorIcon({
  className = "w-6 h-6",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Sleek rounded AI chat bubble */}
      <path
        d="M12 3C6.9 3 3 6.55 3 11.1c0 2.28 1 4.35 2.66 5.83-.17 1.32-.67 2.55-1.35 3.47a.5.5 0 0 0 .52.78c1.73-.4 3.36-1.08 4.46-1.78.86.2 1.77.3 2.71.3 5.1 0 9-3.55 9-8.6C21 6.55 17.1 3 12 3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 4-point AI intelligence star inside the bubble */}
      <path
        d="M12 6.8l.95 2.55 2.55.95-2.55.95L12 13.8l-.95-2.55-2.55-.95 2.55-.95L12 6.8Z"
        fill="currentColor"
      />
      {/* Secondary AI sparkle accent */}
      <circle cx="16.4" cy="7.4" r="1" fill="currentColor" />
    </svg>
  );
}
