import React from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { User, ShieldCheck, Calendar, Mail, Lock } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const dbUser = await db.user.findUnique({
    where: { id: user.id },
  });

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2">
          <User className="w-7 h-7 text-[#1668FF]" /> My Candidate Profile
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Your registered details and training account settings.
        </p>
      </div>

      <div className="bg-white border border-blue-100 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
          <div className="w-16 h-16 rounded-2xl bg-[#1668FF] text-white font-extrabold text-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
            <div className="text-xs font-mono text-[#1668FF] font-semibold">Candidate ID: {user.empId}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#F8FAFC] p-4 rounded-xl border border-slate-200/80 space-y-1">
            <div className="text-slate-500 flex items-center gap-1.5 font-semibold">
              <Mail className="w-4 h-4 text-[#1668FF]" /> Email Address
            </div>
            <div className="text-slate-900 font-mono font-medium">{user.email}</div>
          </div>

          <div className="bg-[#F8FAFC] p-4 rounded-xl border border-slate-200/80 space-y-1">
            <div className="text-slate-500 flex items-center gap-1.5 font-semibold">
              <Calendar className="w-4 h-4 text-[#1668FF]" /> Registration Date
            </div>
            <div className="text-slate-900 font-medium">{formatDate(dbUser?.joiningDate)}</div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1.5 text-emerald-600 font-semibold">
            <ShieldCheck className="w-4 h-4" /> Account Status: ACTIVE
          </span>
          <Link
            href="/force-password"
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200 transition font-semibold flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5 text-[#1668FF]" /> Change Password
          </Link>
        </div>
      </div>
    </div>
  );
}
