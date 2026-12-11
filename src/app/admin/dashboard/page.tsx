import React from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  Users,
  BookOpen,
  Video,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from "lucide-react";

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const totalLearners = await db.user.count({ where: { role: "LEARNER" } });
  const activeLearners = await db.user.count({ where: { role: "LEARNER", status: "ACTIVE" } });
  const totalCourses = await db.course.count();
  const totalVideos = await db.video.count();
  const completedTrainings = await db.enrollment.count({ where: { status: "COMPLETED" } });
  const pendingTrainings = await db.enrollment.count({ where: { status: "ENROLLED" } });

  const recentUsers = await db.user.findMany({
    where: { role: "LEARNER" },
    take: 8,
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-8">
      {/* Admin Title Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-red-950/80 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-2 shadow-2xl">
        <div className="flex items-center gap-2 text-red-400 font-bold text-xs uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4" /> SCPL Admin Panel
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Admin Dashboard
        </h1>
        <p className="text-xs sm:text-sm text-slate-300">
          Logged in as: <strong className="text-white">{user.name}</strong> ({user.email})
        </p>
      </div>

      {/* Dashboard Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>Candidates</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-white">{totalLearners}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>Active</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">{activeLearners}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>Courses</span>
            <BookOpen className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-white">{totalCourses}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>Videos</span>
            <Video className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white">{totalVideos}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>Certified</span>
            <Award className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">{completedTrainings}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
          <div className="text-[11px] text-slate-400 font-bold uppercase flex items-center justify-between">
            <span>In Progress</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400">{pendingTrainings}</div>
        </div>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Link
          href="/admin/users"
          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 p-4 rounded-2xl flex items-center gap-3 transition text-white group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-950 text-blue-400 flex items-center justify-center shrink-0 border border-blue-800">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold group-hover:text-blue-400 transition">Candidates</div>
            <div className="text-[10px] text-slate-400">Manage registered users</div>
          </div>
        </Link>

        <Link
          href="/admin/videos"
          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 p-4 rounded-2xl flex items-center gap-3 transition text-white group"
        >
          <div className="w-10 h-10 rounded-xl bg-red-950 text-red-400 flex items-center justify-center shrink-0 border border-red-800">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold group-hover:text-red-400 transition">Training Videos</div>
            <div className="text-[10px] text-slate-400">Upload & manage videos</div>
          </div>
        </Link>

        <Link
          href="/admin/courses"
          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 p-4 rounded-2xl flex items-center gap-3 transition text-white group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-950 text-amber-400 flex items-center justify-center shrink-0 border border-amber-800">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold group-hover:text-amber-400 transition">Courses</div>
            <div className="text-[10px] text-slate-400">Configure training course</div>
          </div>
        </Link>

        <Link
          href="/admin/reports"
          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 p-4 rounded-2xl flex items-center gap-3 transition text-white group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-950 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-800">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold group-hover:text-emerald-400 transition">Reports</div>
            <div className="text-[10px] text-slate-400">Completion status & CSV</div>
          </div>
        </Link>
      </div>

      {/* Recently Registered Candidates */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-400" /> Recently Registered Candidates
          </h3>
          <Link href="/admin/users" className="text-xs text-blue-400 hover:text-blue-300 font-semibold">
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recentUsers.map((u) => (
            <div key={u.id} className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-white">{u.name}</div>
                <div className="text-slate-400 text-[11px]">{u.email} • ID: {u.empId}</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 text-[10px] font-bold border border-emerald-800">
                {u.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
