import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Subtle background accent glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-[0.03] pointer-events-none"
        style={{ background: "radial-gradient(circle, #0078d4 0%, transparent 70%)" }}
      />

      <div className="relative z-10 flex flex-col items-center gap-8 px-6 text-center">
        {/* Logo / Wordmark */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0078d4] flex items-center justify-center">
            <span className="text-white font-bold text-lg">Z</span>
          </div>
          <h1
            className="text-4xl font-bold tracking-tight"
            style={{ fontFamily: "'JetBrains Mono', monospace", color: "#d4d4d4" }}
          >
            zenform
          </h1>
        </div>

        {/* Tagline */}
        <p className="text-lg text-muted-foreground max-w-md leading-relaxed">
          Build beautiful forms, effortlessly.
        </p>

        {/* CTA */}
        <Link
          href="/auth/signup"
          className="inline-flex items-center justify-center h-11 px-8 rounded-lg bg-[#0078d4] text-white font-medium text-sm hover:bg-[#1a8ad4] transition-colors duration-200"
        >
          Get Started
          <svg
            className="ml-2 w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </Link>

        {/* footer */}
        <p
          className="text-xs mt-8 tracking-wider uppercase"
          style={{ fontFamily: "'JetBrains Mono', monospace", color: "#5a5a5a" }}
        >
          forms that convert
        </p>
      </div>
    </main>
  );
}
