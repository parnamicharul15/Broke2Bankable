interface AiBotAvatarProps {
  size?: number;
  mood?: "idle" | "thinking" | "happy" | "listening";
  variant?: "dark" | "light";
  className?: string;
}

export function AiBotAvatar({
  size = 40,
  mood = "idle",
  variant = "dark",
  className = "",
}: AiBotAvatarProps) {
  const ringColor =
    mood === "thinking" || mood === "listening"
      ? "#F59E0B"
      : variant === "dark"
        ? "#38BDF8"
        : "#FBBF24";

  const bodyFill = variant === "dark" ? "#0F2242" : "#132B52";
  const visorFill = "#061021";
  const eyeColor =
    mood === "thinking"
      ? "#FCD34D"
      : mood === "listening"
        ? "#34D399"
        : "#38BDF8";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 ${mood === "idle" ? "animate-bot-float" : ""} ${className}`}
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="30"
        stroke={ringColor}
        strokeWidth="2.2"
        strokeOpacity={mood === "thinking" || mood === "listening" ? 0.95 : 0.55}
      />

      <line
        x1="32"
        y1="16"
        x2="32"
        y2="9"
        stroke={ringColor}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="7.5" r="3.2" fill={eyeColor} />

      <rect x="8" y="29" width="5" height="10" rx="2.5" fill={ringColor} />
      <rect x="51" y="29" width="5" height="10" rx="2.5" fill={ringColor} />

      <rect
        x="12"
        y="17"
        width="40"
        height="32"
        rx="13"
        fill={bodyFill}
        stroke={ringColor}
        strokeWidth="2.2"
      />

      <rect x="17" y="24" width="30" height="17" rx="7.5" fill={visorFill} />

      {mood === "happy" ? (
        <>
          <path
            d="M22 33.5C23.5 30 27.5 30 29 33.5"
            stroke={eyeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M35 33.5C36.5 30 40.5 30 42 33.5"
            stroke={eyeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </>
      ) : mood === "thinking" ? (
        <>
          <circle cx="25.5" cy="32.5" r="2.8" fill={eyeColor} />
          <rect x="35" y="31.2" width="7" height="2.8" rx="1.4" fill={eyeColor} />
        </>
      ) : (
        <>
          <rect
            x="22.5"
            y="29"
            width="6"
            height="7"
            rx="3"
            fill={eyeColor}
            className="animate-bot-eye"
          />
          <rect
            x="35.5"
            y="29"
            width="6"
            height="7"
            rx="3"
            fill={eyeColor}
            className="animate-bot-eye"
          />
        </>
      )}

      <path
        d="M28 45C30 46.8 34 46.8 36 45"
        stroke={ringColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
    </svg>
  );
}
