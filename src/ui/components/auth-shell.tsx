import Link from "next/link";
import {
  CheckIcon,
  LogoMark,
  MessageIcon,
  SparklesIcon,
  UsersIcon,
} from "./icons";

const points = [
  { Icon: SparklesIcon, text: "Share moments, photos and links with your friends" },
  { Icon: UsersIcon, text: "A feed made only of people you chose" },
  { Icon: MessageIcon, text: "Private one-to-one conversations" },
];

// Decorative "social graph": people (nodes) linked by friendships (edges).
const nodes = [
  { x: 250, y: 90, r: 26 },
  { x: 330, y: 230, r: 16 },
  { x: 170, y: 290, r: 34 },
  { x: 300, y: 420, r: 22 },
  { x: 120, y: 500, r: 14 },
  { x: 220, y: 600, r: 30 },
  { x: 340, y: 680, r: 18 },
  { x: 150, y: 760, r: 22 },
] as const;
const edges = [
  [0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 5],
  [4, 5], [5, 6], [5, 7], [3, 6], [4, 7],
] as const;

function NetworkBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 380 820"
      preserveAspectRatio="xMaxYMid meet"
      className="pointer-events-none absolute inset-y-0 right-0 h-full w-1/2 max-w-sm"
    >
      <g className="stroke-line" strokeWidth="2">
        {edges.map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            x1={nodes[a].x}
            y1={nodes[a].y}
            x2={nodes[b].x}
            y2={nodes[b].y}
          />
        ))}
      </g>
      {nodes.map(({ x, y, r }, i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          strokeWidth="2"
          className={
            i % 3 === 0
              ? "fill-accent-soft stroke-accent/30"
              : "fill-surface stroke-line"
          }
        />
      ))}
    </svg>
  );
}

/** Split authentication layout: brand panel (desktop) + form column. */
export function AuthShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden border-r border-line bg-surface p-12 lg:flex lg:flex-col lg:justify-between">
        <NetworkBackdrop />
        <Link
          href="/"
          className="relative inline-flex min-h-11 items-center gap-2.5 self-start text-lg font-extrabold tracking-tight text-ink"
        >
          <LogoMark />
          MiniNet
        </Link>
        <div className="relative max-w-md">
          <p className="text-4xl leading-tight font-extrabold tracking-tight">
            Your people.
            <br />
            <span className="text-accent">A little closer.</span>
          </p>
          <ul className="mt-8 space-y-4">
            {points.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-muted">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Icon className="size-[18px]" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-sm text-subtle">
          <CheckIcon className="size-4 text-success" />
          No ads, no algorithm. Just your friends.
        </p>
      </aside>

      <div className="flex flex-col px-5 py-8 sm:px-10">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2.5 self-start text-lg font-extrabold tracking-tight lg:hidden"
        >
          <LogoMark />
          MiniNet
        </Link>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
