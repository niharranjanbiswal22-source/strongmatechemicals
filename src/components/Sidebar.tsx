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
}

export default function Sidebar({ role = "LEARNER" }: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = role === "ADMIN" || role === "TRAINER";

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
    <aside className="w-64 bg-slate-900 border-r border-slate-800 shrink-0 hidden lg:block p-4 space-y-6 min-h-[calc(100vh-5rem)]">
      <div className="px-3">
        <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
          {isAdmin ? "Admin Panel" : "Candidate Training"}
        </span>
      </div>

      <nav className="space-y-1">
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
                  ? "bg-gradient-to-r from-red-600 to-red-700 text-white shadow-md shadow-red-950/40"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400"}`} />
              <span>{link.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="pt-6 border-t border-slate-800 px-3">
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-400 space-y-1">
          <div className="font-bold text-slate-200">Strongmate Chemicals</div>
          <div className="text-[10px] text-emerald-400 font-semibold">Training & Certification</div>
        </div>
      </div>
    </aside>
  );
}
