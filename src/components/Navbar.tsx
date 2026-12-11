"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, LogOut, ShieldCheck, Award, PlayCircle } from "lucide-react";

interface NavbarProps {
  user?: {
    id: string;
    name: string;
    empId: string;
    email: string;
    role: string;
    department: string;
  } | null;
  theme?: "light" | "dark";
}

export default function Navbar({ user, theme = "light" }: NavbarProps) {
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const isDark = theme === "dark";

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 backdrop-blur-md border-b shadow-sm ${
        isDark
          ? "bg-slate-900/95 border-slate-800 text-white"
          : "bg-[#F5F9FF]/95 border-blue-100 text-slate-900"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logos */}
        <Link
          href={user ? (user.role === "ADMIN" || user.role === "TRAINER" ? "/admin/dashboard" : "/dashboard") : "/"}
          className="flex items-center gap-3 sm:gap-4 group"
        >
          <div className="relative h-8 sm:h-10 w-28 sm:w-40 bg-white px-2 py-0.5 rounded-xl shadow-sm border border-blue-100 flex items-center justify-center">
            <Image
              src="/images/strongmate-logo.png"
              alt="Strongmate Chemicals Logo"
              fill
              className="object-contain p-1"
              priority
            />
          </div>

          <div className={`h-6 w-px hidden sm:block ${isDark ? "bg-slate-700" : "bg-blue-200"}`} />

          <div className="relative h-8 sm:h-10 w-24 sm:w-36 bg-white px-2 py-0.5 rounded-xl shadow-sm border border-blue-100 hidden xs:flex sm:flex items-center justify-center">
            <Image
              src="/images/qlumate-logo.png"
              alt="Qlumate Brand Logo"
              fill
              className="object-contain p-1"
              priority
            />
          </div>
        </Link>

        {/* Right Section */}
        {user ? (
          <div className="flex items-center gap-3">
            {user.role === "LEARNER" && (
              <div className="hidden md:flex items-center gap-2 mr-2">
                <Link
                  href="/dashboard"
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border ${
                    isDark
                      ? "bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-slate-700"
                      : "bg-white hover:bg-blue-50 text-slate-700 border-blue-100 shadow-sm"
                  }`}
                >
                  <PlayCircle className="w-3.5 h-3.5 text-[#1668FF]" /> Training Videos
                </Link>
                <Link
                  href="/dashboard/certificates"
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border ${
                    isDark
                      ? "bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-slate-700"
                      : "bg-white hover:bg-blue-50 text-slate-700 border-blue-100 shadow-sm"
                  }`}
                >
                  <Award className="w-3.5 h-3.5 text-[#FF8552]" /> Certificate
                </Link>
              </div>
            )}

            {/* User Menu Dropdown */}
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className={`flex items-center gap-2.5 p-1.5 pr-3 rounded-xl border transition ${
                  isDark
                    ? "bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-white"
                    : "bg-white hover:bg-blue-50 border-blue-100 text-slate-800 shadow-sm"
                }`}
              >
                <div className="w-8 h-8 rounded-lg bg-[#1668FF] text-white font-bold text-xs flex items-center justify-center shadow-sm">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold flex items-center gap-1">
                    {user.name.split(" ")[0]}
                    {user.role !== "LEARNER" && (
                      <span className="text-[10px] bg-blue-100 text-[#1668FF] px-1.5 py-0.2 rounded font-semibold uppercase">
                        {user.role}
                      </span>
                    )}
                  </div>
                  <div className={`text-[10px] font-mono ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                    ID: {user.empId}
                  </div>
                </div>
              </button>

              {dropdownOpen && (
                <div
                  className={`absolute right-0 mt-2 w-60 rounded-2xl shadow-xl p-2 z-50 border divide-y ${
                    isDark
                      ? "bg-slate-900 border-slate-800 text-slate-200 divide-slate-800"
                      : "bg-white border-blue-100 text-slate-700 divide-slate-100"
                  }`}
                >
                  <div className="p-3">
                    <p className={`text-xs font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{user.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  </div>

                  <div className="py-1">
                    {user.role === "ADMIN" || user.role === "TRAINER" ? (
                      <Link
                        href="/admin/dashboard"
                        onClick={() => setDropdownOpen(false)}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-blue-50/10 flex items-center gap-2 text-[#1668FF] font-semibold transition"
                      >
                        <ShieldCheck className="w-4 h-4" /> Admin Portal
                      </Link>
                    ) : (
                      <Link
                        href="/dashboard/profile"
                        onClick={() => setDropdownOpen(false)}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-blue-50 flex items-center gap-2 transition"
                      >
                        <User className="w-4 h-4 text-[#1668FF]" /> My Profile
                      </Link>
                    )}
                  </div>

                  <div className="pt-1">
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-red-50 text-red-500 flex items-center gap-2 font-medium transition"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <Link
            href="/"
            className="px-4 py-2 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition"
          >
            Candidate Login
          </Link>
        )}
      </div>
    </header>
  );
}
