"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, PlayCircle, Award, User, Users, Video, BarChart3 } from "lucide-react";

interface MobileNavProps {
  role?: string;
}

export default function MobileNav({ role }: MobileNavProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin") || role === "ADMIN";

  const learnerLinks = [
    { name: "Videos", href: "/dashboard", icon: PlayCircle },
    { name: "Certificate", href: "/dashboard/certificates", icon: Award },
    { name: "Profile", href: "/dashboard/profile", icon: User },
  ];

  const adminLinks = [
    { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Candidates", href: "/admin/users", icon: Users },
    { name: "Videos", href: "/admin/videos", icon: Video },
    { name: "Reports", href: "/admin/reports", icon: BarChart3 },
  ];

  const links = isAdmin ? adminLinks : learnerLinks;

  return (
    <nav aria-label="Mobile Navigation" className="fixed bottom-0 inset-x-0 z-50 bg-slate-900/95 backdrop-blur-lg border-t border-slate-800 lg:hidden px-2 py-1.5 flex items-center justify-around text-slate-400 shadow-2xl">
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
            className={`flex flex-col items-center gap-1 text-[10px] font-medium px-3 py-1 rounded-lg transition-all ${
              isActive ? "text-red-500 font-bold" : "hover:text-slate-200"
            }`}
          >
            <Icon className={`w-5 h-5 ${isActive ? "text-red-500" : "text-slate-400"}`} />
            <span>{link.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
