import React from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  Users,
  Video,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [totalLearners, activeLearners, totalVideos, certificatesIssued, pendingTrainings, recentUsers] =
    await Promise.all([
      db.user.count({ where: { role: "LEARNER" } }),
      db.user.count({ where: { role: "LEARNER", status: "ACTIVE" } }),
      db.video.count(),
      db.certificate.count(),
      db.enrollment.count({ where: { status: "ENROLLED" } }),
      db.user.findMany({
        where: { role: "LEARNER" },
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          empId: true,
          status: true,
        },
      }),
    ]);

  return (
    <div className="space-y-6">
      {/* Royal Blue Admin Banner (Matching Candidate Dashboard) */}
      <div className="bg-gradient-to-br from-[#2B7BFF] to-[#1158D6] rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-blue-500/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" /> SCPL Admin Panel
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Admin Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-blue-100">
              Logged in as <strong className="text-white">{user.name}</strong> ({user.email})
            </p>
          </div>

          <Link
            href="/admin/videos"
            className="px-5 py-2.5 bg-white text-[#1668FF] hover:bg-blue-50 rounded-xl text-xs font-bold transition inline-flex items-center gap-2 shadow self-start sm:self-auto"
          >
            <Video className="w-4 h-4" />
            <span>Manage Training Videos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Lightweight Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-blue-100 p-4 rounded-2xl space-y-1 shadow-sm">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>Candidates</span>
            <Users className="w-4 h-4 text-[#1668FF]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{totalLearners}</div>
          <div className="text-[11px] text-emerald-600 font-medium">{activeLearners} Active</div>
        </div>

        <div className="bg-white border border-blue-100 p-4 rounded-2xl space-y-1 shadow-sm">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>Training Videos</span>
            <Video className="w-4 h-4 text-[#1668FF]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{totalVideos}</div>
          <div className="text-[11px] text-slate-400">Published Lessons</div>
        </div>

        <div className="bg-white border border-blue-100 p-4 rounded-2xl space-y-1 shadow-sm">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>Certificates</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600">{certificatesIssued}</div>
          <div className="text-[11px] text-slate-400">Issued to Candidates</div>
        </div>

        <div className="bg-white border border-blue-100 p-4 rounded-2xl space-y-1 shadow-sm">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>In Progress</span>
            <Clock className="w-4 h-4 text-[#FF8552]" />
          </div>
          <div className="text-2xl font-extrabold text-[#FF8552]">{pendingTrainings}</div>
          <div className="text-[11px] text-slate-400">Currently Learning</div>
        </div>
      </div>

      {/* Quick Action Cards (Only Videos, Candidates, Reports — No Course/Module clutter) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/admin/videos"
          className="bg-white hover:border-[#1668FF] border border-blue-100 p-5 rounded-2xl flex items-center gap-3.5 transition shadow-sm group"
        >
          <div className="w-11 h-11 rounded-xl bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 group-hover:text-[#1668FF] transition">
              Training Videos (Edit Mode)
            </div>
            <div className="text-xs text-slate-400">Add, edit, or reorder videos</div>
          </div>
        </Link>

        <Link
          href="/admin/users"
          className="bg-white hover:border-[#1668FF] border border-blue-100 p-5 rounded-2xl flex items-center gap-3.5 transition shadow-sm group"
        >
          <div className="w-11 h-11 rounded-xl bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 group-hover:text-[#1668FF] transition">
              Registered Candidates
            </div>
            <div className="text-xs text-slate-400">View & manage candidate accounts</div>
          </div>
        </Link>

        <Link
          href="/admin/reports"
          className="bg-white hover:border-[#1668FF] border border-blue-100 p-5 rounded-2xl flex items-center gap-3.5 transition shadow-sm group"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 group-hover:text-[#1668FF] transition">
              Completion Reports
            </div>
            <div className="text-xs text-slate-400">Track progress & export CSV</div>
          </div>
        </Link>
      </div>

      {/* Recently Registered Candidates */}
      <div className="bg-white border border-blue-100 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#1668FF]" /> Recently Registered Candidates
          </h2>
          <Link href="/admin/users" className="text-xs text-[#1668FF] hover:underline font-semibold">
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recentUsers.map((u) => (
            <div
              key={u.id}
              className="bg-[#F8FAFC] p-3.5 rounded-xl border border-slate-100 flex items-center justify-between text-xs"
            >
              <div className="min-w-0 pr-2">
                <div className="font-bold text-slate-900 truncate">{u.name}</div>
                <div className="text-slate-500 text-[11px] truncate">
                  {u.email} • ID: {u.empId}
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200 shrink-0 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {u.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
