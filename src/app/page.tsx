import Link from "next/link";
import Logo from "@/components/Logo";

export default function Home() {
  return (
    <div
      className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center animate-fade-in"
      style={{ background: "linear-gradient(135deg, #0f0418 0%, #2e1065 50%, #1a0520 100%)" }}
    >
      {/* Logo */}
      <div className="mb-6 flex justify-center animate-pulse-slow">
        <Logo className="h-[140px] w-[140px]" />
      </div>

      <h1 className="mb-3 text-[2.5rem] font-bold tracking-tight text-slate-100">
        Thyroid Dosage<br />Recommendation System
      </h1>

      <p className="mb-10 max-w-[480px] text-[1.1rem] leading-relaxed text-white/60">
        Evidence-based levothyroxine dosing using TSH levels, body weight, and clinical guidelines.
        Built for medical professionals.
      </p>

      <Link
        href="/login"
        className="inline-block rounded-full bg-slate-100 px-12 py-4 text-[1.1rem] font-semibold text-background shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_8px_30px_rgba(0,0,0,0.4)] active:translate-y-0"
      >
        Get Started
      </Link>

      <p className="mt-12 text-[0.8rem] text-white/25">
        Clinical decision support tool &mdash; v1.0
      </p>
    </div>
  );
}
