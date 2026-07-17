// A friendly minimal octopus mark for Tako. Uses currentColor + accent so it
// adapts to context. `thinking` adds a subtle bob animation.
export function Tako({
  size = 40,
  className = "",
  thinking = false,
}: {
  size?: number;
  className?: string;
  thinking?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${thinking ? "animate-bob" : ""} ${className}`}
      aria-hidden="true"
    >
      {/* head */}
      <path
        d="M32 8c-11 0-19 7.6-19 18v9c0 3.2 2.4 5.2 5 4.4 1.6-.5 2.4-1.2 3.2 0 .9 1.4 2.3 1.4 3.2 0 .9-1.4 2.4-1.4 3.3 0 .9 1.4 2.3 1.4 3.2 0 .8-1.2 1.6-.5 3.2 0 2.6.8 5-1.2 5-4.4v-9c0-10.4-8-18-19-18Z"
        fill="#7C3AED"
      />
      {/* head highlight */}
      <path
        d="M32 8c-11 0-19 7.6-19 18v3c0-10.4 8-18 19-18s19 7.6 19 18v-3c0-10.4-8-18-19-18Z"
        fill="#9F67FF"
      />
      {/* eyes */}
      <circle cx="25" cy="27" r="4.6" fill="#fff" />
      <circle cx="39" cy="27" r="4.6" fill="#fff" />
      <circle cx="26" cy="28" r="2.2" fill="#1a1a1f" />
      <circle cx="40" cy="28" r="2.2" fill="#1a1a1f" />
      <circle cx="26.9" cy="27.2" r="0.7" fill="#fff" />
      <circle cx="40.9" cy="27.2" r="0.7" fill="#fff" />
      {/* smile */}
      <path
        d="M28 34c1.4 1.6 6.6 1.6 8 0"
        stroke="#3d1d7a"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
