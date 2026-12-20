import {
  Activity,
  Award,
  Dumbbell,
  Flag,
  Flame,
  Medal,
  Target,
  Timer,
  Trophy,
  Users,
} from "./LeagueIcons";

const backdropIcons = [
  { Icon: Dumbbell, top: "6%", left: "4%", size: 54, rotate: -18, opacity: 0.11, tone: "gold", delay: "0s" },
  { Icon: Flame, top: "10%", left: "26%", size: 32, rotate: 12, opacity: 0.08, tone: "red", delay: "1.2s" },
  { Icon: Trophy, top: "8%", left: "72%", size: 58, rotate: 14, opacity: 0.1, tone: "gold", delay: "0.6s" },
  { Icon: Timer, top: "14%", left: "91%", size: 36, rotate: -14, opacity: 0.1, tone: "ivory", delay: "2.1s" },
  { Icon: Target, top: "24%", left: "11%", size: 42, rotate: 8, opacity: 0.07, tone: "red", delay: "1.8s" },
  { Icon: Medal, top: "22%", left: "54%", size: 28, rotate: -10, opacity: 0.06, tone: "gold", delay: "0.9s" },
  { Icon: Activity, top: "29%", left: "86%", size: 62, rotate: -16, opacity: 0.1, tone: "gold", delay: "2.7s" },
  { Icon: Activity, top: "36%", left: "3%", size: 34, rotate: -20, opacity: 0.09, tone: "red", delay: "1.5s" },
  { Icon: Award, top: "40%", left: "34%", size: 24, rotate: 22, opacity: 0.055, tone: "ivory", delay: "0.3s" },
  { Icon: Users, top: "44%", left: "93%", size: 46, rotate: 10, opacity: 0.085, tone: "ivory", delay: "2.4s" },
  { Icon: Timer, top: "51%", left: "16%", size: 48, rotate: 16, opacity: 0.08, tone: "gold", delay: "1.1s" },
  { Icon: Medal, top: "54%", left: "64%", size: 26, rotate: -8, opacity: 0.065, tone: "gold", delay: "3.0s" },
  { Icon: Dumbbell, top: "61%", left: "81%", size: 66, rotate: 24, opacity: 0.095, tone: "red", delay: "0.4s" },
  { Icon: Dumbbell, top: "64%", left: "5%", size: 38, rotate: -12, opacity: 0.085, tone: "ivory", delay: "2.2s" },
  { Icon: Activity, top: "71%", left: "44%", size: 34, rotate: 8, opacity: 0.06, tone: "gold", delay: "1.6s" },
  { Icon: Target, top: "74%", left: "90%", size: 44, rotate: -20, opacity: 0.08, tone: "gold", delay: "0.8s" },
  { Icon: Flag, top: "79%", left: "21%", size: 30, rotate: 15, opacity: 0.075, tone: "red", delay: "2.8s" },
  { Icon: Trophy, top: "84%", left: "6%", size: 52, rotate: -14, opacity: 0.1, tone: "gold", delay: "1.4s" },
  { Icon: Flame, top: "86%", left: "67%", size: 42, rotate: 18, opacity: 0.09, tone: "red", delay: "0.2s" },
  { Icon: Medal, top: "91%", left: "36%", size: 40, rotate: -9, opacity: 0.07, tone: "ivory", delay: "2.0s" },
  { Icon: Trophy, top: "92%", left: "87%", size: 34, rotate: 16, opacity: 0.09, tone: "gold", delay: "1.0s" },
] as const;

export function PublicBackdrop() {
  return (
    <div className="public-backdrop" aria-hidden="true">
      <svg className="backdrop-trails" viewBox="0 0 1440 900" preserveAspectRatio="none">
        <path
          d="M -60 160 C 260 60, 480 340, 820 210 C 1100 105, 1260 280, 1500 170"
          fill="none"
          stroke="rgba(201, 154, 50, 0.14)"
          strokeWidth="2"
          strokeDasharray="8 12"
        />
        <path
          d="M -40 520 C 310 640, 560 390, 910 540 C 1180 655, 1310 470, 1500 590"
          fill="none"
          stroke="rgba(197, 31, 39, 0.13)"
          strokeWidth="2"
          strokeDasharray="6 14"
        />
        <path
          d="M -50 810 C 340 720, 660 880, 1020 750 C 1220 680, 1360 820, 1500 760"
          fill="none"
          stroke="rgba(244, 239, 228, 0.08)"
          strokeWidth="1.5"
          strokeDasharray="4 10"
        />
      </svg>

      {backdropIcons.map(({ Icon, top, left, size, rotate, opacity, tone, delay }, idx) => (
        <span
          key={idx}
          className={`backdrop-icon tone-${tone}`}
          style={{
            top,
            left,
            ["--icon-opacity" as string]: opacity,
            ["--icon-opacity-light" as string]: opacity * 2.6,
            animationDelay: delay,
            ["--icon-rot" as string]: `${rotate}deg`,
          }}
        >
          <Icon size={size} strokeWidth={1.5} />
        </span>
      ))}
    </div>
  );
}
