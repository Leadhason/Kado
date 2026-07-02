"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();

  const navLinks = [
    { name: "Overview", href: "/dashboard" },
    { name: "Subjects", href: "/subjects" },
    { name: "Notes", href: "/notes" },
    { name: "Reviews", href: "/reviews" },
    { name: "Analytics", href: "/analytics" },
  ];

  return (
    <nav className="h-[44px] border-b border-[var(--border)] bg-[var(--base)] px-6 flex items-center justify-between text-[13px]">
      {/* Left side: Logo */}
      <div className="flex items-center gap-6">
        <Link 
          href="/dashboard" 
          className="font-medium text-[13px] text-[var(--text-primary)] tracking-[0.02em]"
        >
          Kado
        </Link>

        {/* Center: Nav links */}
        <div className="flex items-center gap-1.5">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`text-[12px] px-3 py-1.5 rounded-[6px] transition-colors ${
                  isActive
                    ? "bg-[var(--surface)] text-[var(--text-primary)]"
                    : "text-[var(--text-faint)] hover:text-[var(--text-primary)]"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Right side: AI pill + Settings icon */}
      <div className="flex items-center gap-3">
        <button
          className="bg-[var(--text-primary)] text-[var(--base)] text-[11px] font-medium py-1 px-3 rounded-[20px] flex items-center gap-1 hover:opacity-90 active:opacity-95 transition-opacity cursor-pointer"
          onClick={() => {
            // Global AI assistant modal open trigger (mocked for now)
            alert("AI assistant modal");
          }}
        >
          <i className="ti ti-sparkles text-[12px]"></i>
          <span>AI</span>
        </button>

        <Link
          href="/settings"
          className="w-[28px] h-[28px] rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--text-faint)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)] transition-colors"
        >
          <i className="ti ti-settings text-[15px]"></i>
        </Link>
      </div>
    </nav>
  );
}
