import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BookOpen, Play, CheckCircle2, Clock, Award, ArrowRight } from "lucide-react";
import { formatDuration } from "@/lib/utils";

export default async function CourseDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;

  const course = await db.course.findUnique({
    where: { id },
    include: {
      modules: {
        orderBy: { orderIndex: "asc" },
        include: {
          videos: {
            orderBy: { orderIndex: "asc" },
            include: {
              videoProgress: {
                where: { userId: user.id },
              },
            },
          },
        },
      },
      enrollments: {
        where: { userId: user.id },
      },
    },
  });

  if (!course) notFound();

  const enrollment = course.enrollments[0];
  const progressPercent = enrollment?.progress || 0;
  const allVideos = course.modules.flatMap((m) => m.videos);
  const completedCount = allVideos.filter((v) => v.videoProgress[0]?.isCompleted).length;
  const computedProgress = allVideos.length > 0 ? Math.round((completedCount / allVideos.length) * 100) : progressPercent;

  return (
    <div className="space-y-8">
      {/* Course Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
            {course.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
            {course.description}
          </p>
        </div>

        {/* Progress Bar Header */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 max-w-lg space-y-2">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-slate-300">
              Your Progress ({completedCount}/{allVideos.length} Videos)
            </span>
            <span className="text-amber-400 font-mono text-sm">{computedProgress}%</span>
          </div>
          <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-red-600 to-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${computedProgress}%` }}
            />
          </div>
        </div>

        {computedProgress >= 100 && (
          <div>
            <Link
              href="/dashboard/certificates"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow"
            >
              <Award className="w-4 h-4" />
              <span>VIEW & DOWNLOAD CERTIFICATE</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Videos List */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-red-500" /> Training Video Lessons
        </h2>

        <div className="space-y-3">
          {allVideos.map((vid, idx) => {
            const vp = vid.videoProgress[0];
            const isCompleted = vp?.isCompleted || false;
            const watchedPct = vp?.watchedPercentage || 0;

            return (
              <div
                key={vid.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-700 transition"
              >
                <div className="flex items-start gap-3">
                  {vid.thumbnailUrl ? (
                    <div className="relative w-24 h-16 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shrink-0">
                      <img src={vid.thumbnailUrl} alt={vid.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        {isCompleted ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-black/60" />
                        ) : (
                          <Play className="w-4 h-4 text-white fill-current" />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-red-950/80 border border-red-800/60 flex items-center justify-center text-red-400 shrink-0 mt-0.5">
                      {isCompleted ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <Play className="w-4 h-4 fill-current" />}
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        VIDEO {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                      </span>
                      <h4 className="text-sm font-bold text-white">{vid.title}</h4>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-1">{vid.description}</p>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 pt-0.5">
                      <Clock className="w-3 h-3" /> {formatDuration(vid.duration)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  {watchedPct > 0 && (
                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-amber-400">{watchedPct}%</div>
                      <div className="text-[10px] text-slate-400">Watched</div>
                    </div>
                  )}

                  <Link
                    href={`/dashboard/watch/${vid.id}`}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow ${
                      isCompleted
                        ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                        : "bg-red-600 hover:bg-red-500 text-white shadow-red-950/50"
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isCompleted ? "REWATCH" : watchedPct > 0 ? "RESUME" : "WATCH NOW"}</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
