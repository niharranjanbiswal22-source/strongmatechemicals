"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, PlayCircle, Award, User, Users, Video, BarChart3 } from "lucide-react";

interface MobileNavProps {
  role?: string;
  theme?: "light" | "dark";
}

export default function MobileNav({ role, theme = "light" }: MobileNavProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin") || role === "ADMIN";
  const isDark = theme === "dark";

  const learnerLinks = [
    { name: "Videos", href: "/dashboard", icon: PlayCircle },
    { name: "Certificate", href: "/dashboard/certificates", icon: Award },
    { name: "Profile", href: "/dashboard/profile", icon: User },
  ];

  const adminLinks = [
    { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Videos", href: "/admin/videos", icon: Video },
    { name: "Candidates", href: "/admin/users", icon: Users },
    { name: "Reports", href: "/admin/reports", icon: BarChart3 },
  ];

  const links = isAdmin ? adminLinks : learnerLinks;

  return (
    <nav
      aria-label="Mobile Navigation"
      className={`fixed bottom-0 inset-x-0 z-50 border-t lg:hidden px-2 py-1.5 flex items-center justify-around shadow-lg ${
        isDark
          ? "bg-slate-900 border-slate-800 text-slate-400"
          : "bg-white border-blue-100 text-slate-500"
      }`}
    >
      {links.map((link) => {
        const Icon = link.icon;
        const isActive =
          link.href === "/dashboard"
            ? pathname === "/dashboard" ||
              pathname.startsWith("/dashboard/watch") ||
              pathname.startsWith("/dashboard/courses")
            : link.href === "/admin/dashboard"
            ? pathname === "/admin/dashboard"
            : pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex flex-col items-center gap-1 text-[10px] font-medium px-3 py-1 rounded-lg transition-colors ${
              isActive
                ? isDark
                  ? "text-red-500 font-bold"
                  : "text-[#1668FF] font-bold"
                : isDark
                ? "hover:text-slate-200"
                : "hover:text-slate-800"
            }`}
          >
            <Icon
              className={`w-5 h-5 ${
                isActive ? (isDark ? "text-red-500" : "text-[#1668FF]") : "text-slate-400"
              }`}
            />
            <span>{link.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
