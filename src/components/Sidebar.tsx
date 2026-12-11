"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Award,
  User,
  Users,
  Video,
  BarChart3,
  PlayCircle,
} from "lucide-react";

interface SidebarProps {
  role?: string;
  theme?: "light" | "dark";
}

export default function Sidebar({ role = "LEARNER", theme = "light" }: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = role === "ADMIN" || role === "TRAINER";
  const isDark = theme === "dark";

  const learnerLinks = [
    { name: "Training Videos", href: "/dashboard", icon: PlayCircle },
    { name: "My Certificate", href: "/dashboard/certificates", icon: Award },
    { name: "My Profile", href: "/dashboard/profile", icon: User },
  ];

  const adminLinks = [
    { name: "Admin Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Candidates", href: "/admin/users", icon: Users },
    { name: "Training Videos", href: "/admin/videos", icon: Video },
    { name: "Courses", href: "/admin/courses", icon: BookOpen },
    { name: "Reports", href: "/admin/reports", icon: BarChart3 },
  ];

  const links = isAdmin ? adminLinks : learnerLinks;

  return (
    <aside
      className={`w-64 border-r shrink-0 hidden lg:block p-4 space-y-6 min-h-[calc(100vh-5rem)] ${
        isDark ? "bg-slate-900 border-slate-800" : "bg-white border-blue-100"
      }`}
    >
      <div className="px-3">
        <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
          {isAdmin ? "Admin Panel" : "Candidate Training"}
        </span>
      </div>

      <nav className="space-y-1.5">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive =
            link.href === "/dashboard"
              ? pathname === "/dashboard" ||
                pathname.startsWith("/dashboard/watch") ||
                pathname.startsWith("/dashboard/courses")
              : pathname === link.href || pathname.startsWith(`${link.href}/`);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? isDark
                    ? "bg-gradient-to-r from-red-600 to-red-700 text-white shadow-md shadow-red-950/40"
                    : "bg-[#1668FF] text-white shadow-md shadow-blue-500/20"
                  : isDark
                  ? "text-slate-300 hover:bg-slate-800 hover:text-white"
                  : "text-slate-600 hover:bg-[#F3F8FF] hover:text-[#1668FF]"
              }`}
            >
              <Icon
                className={`w-4 h-4 ${
                  isActive ? "text-white" : isDark ? "text-slate-400" : "text-slate-400"
                }`}
              />
              <span>{link.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className={`pt-6 border-t px-3 ${isDark ? "border-slate-800" : "border-blue-100"}`}>
        <div
          className={`border rounded-xl p-3 text-[11px] space-y-1 ${
            isDark
              ? "bg-slate-950/70 border-slate-800 text-slate-400"
              : "bg-[#F4F8FF] border-blue-100 text-slate-500"
          }`}
        >
          <div className={`font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
            Strongmate Chemicals
          </div>
          <div className={`text-[10px] font-semibold ${isDark ? "text-emerald-400" : "text-[#1668FF]"}`}>
            Training & Certification
          </div>
        </div>
      </div>
    </aside>
  );
}
