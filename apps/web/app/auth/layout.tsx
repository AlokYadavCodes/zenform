import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 relative">
      {/* Subtle background glow */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full opacity-[0.02] pointer-events-none"
        style={{ background: "radial-gradient(circle, #0078d4 0%, transparent 70%)" }}
      />

      <div className="relative z-10 w-full max-w-[420px] flex flex-col gap-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 self-center group">
          <div className="w-8 h-8 rounded-md bg-[#0078d4] flex items-center justify-center">
            <span className="text-white font-bold text-sm">Z</span>
          </div>
          <span
            className="text-xl font-bold tracking-tight text-[#d4d4d4] group-hover:text-white transition-colors"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            zenform
          </span>
        </Link>

        {/* Auth card */}
        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          {children}
        </div>

        {/* Back to home */}
        <Link
          href="/"
          className="self-center text-xs text-muted-foreground hover:text-foreground transition-colors"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          ← back to home
        </Link>
      </div>
    </div>
  );
}
