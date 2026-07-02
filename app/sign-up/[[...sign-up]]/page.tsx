import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--base)] px-4 overflow-hidden">
      
      {/* Ambient background blur spheres */}
      <div className="absolute top-[-20%] left-[-10%] w-[350px] h-[350px] rounded-full bg-[var(--accent)] opacity-[0.08] dark:opacity-[0.12] blur-[80px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full bg-[#854F0B] opacity-[0.06] dark:opacity-[0.10] blur-[90px] pointer-events-none"></div>

      {/* Modern vector dot-grid pattern */}
      <div 
        className="absolute inset-0 opacity-[0.02] dark:opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(var(--text-primary) 1px, transparent 1px)",
          backgroundSize: "24px 24px"
        }}
      ></div>

      {/* Form Container */}
      <div className="relative z-10 animate-fade-in">
        <SignUp
          appearance={{
            elements: {
              formButtonPrimary: "bg-black hover:bg-neutral-800 text-white transition-colors text-xs rounded-lg font-medium",
              card: "border border-[var(--border)] shadow-sm bg-[var(--base)] text-[var(--text-primary)] rounded-xl",
              headerTitle: "text-[16px] font-medium text-[var(--text-primary)]",
              headerSubtitle: "text-[12px] text-[var(--text-muted)]",
              socialButtonsBlockButton: "border border-[var(--border)] rounded-lg hover:bg-[var(--surface)] text-[12px]",
              footerActionLink: "text-[var(--accent)] hover:underline",
            }
          }}
        />
      </div>

    </div>
  );
}
