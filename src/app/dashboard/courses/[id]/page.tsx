import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PlayCircle, Play, CheckCircle2, Clock, Award, ArrowRight } from "lucide-react";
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
      <div className="bg-gradient-to-br from-[#2B7BFF] to-[#1158D6] rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl shadow-blue-500/20 text-white">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-4xl font-extrabold">
            {course.title}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 leading-relaxed max-w-3xl">
            {course.description}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 max-w-lg space-y-2 text-slate-900 shadow-lg">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-slate-600">
              Your Progress ({completedCount}/{allVideos.length} Videos)
            </span>
            <span className="text-[#1668FF] font-mono text-sm">{computedProgress}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#2B7BFF] to-[#1668FF] h-full rounded-full transition-all duration-500"
              style={{ width: `${computedProgress}%` }}
            />
          </div>
        </div>

        {computedProgress >= 100 && (
          <div>
            <Link
              href="/dashboard/certificates"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#1668FF] hover:bg-blue-50 rounded-xl text-xs font-bold transition shadow"
            >
              <Award className="w-4 h-4" />
              <span>VIEW & DOWNLOAD CERTIFICATE</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <PlayCircle className="w-5 h-5 text-[#1668FF]" /> Training Video Lessons
        </h2>

        <div className="space-y-3">
          {allVideos.map((vid, idx) => {
            const vp = vid.videoProgress[0];
            const isCompleted = vp?.isCompleted || false;
            const watchedPct = vp?.watchedPercentage || 0;

            return (
              <div
                key={vid.id}
                className="bg-white border border-blue-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-300 shadow-sm transition"
              >
                <div className="flex items-start gap-3">
                  {vid.thumbnailUrl ? (
                    <div className="relative w-24 h-16 rounded-xl overflow-hidden bg-slate-100 border border-blue-100 shrink-0">
                      <img src={vid.thumbnailUrl} alt={vid.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-slate-900/35 flex items-center justify-center">
                        {isCompleted ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-slate-900/60" />
                        ) : (
                          <Play className="w-4 h-4 text-white fill-current" />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0 mt-0.5">
                      {isCompleted ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Play className="w-4 h-4 fill-current" />}
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#1668FF]">
                        VIDEO {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{vid.title}</h4>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1">{vid.description}</p>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 pt-0.5">
                      <Clock className="w-3 h-3" /> {formatDuration(vid.duration)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  {watchedPct > 0 && (
                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-[#1668FF]">{watchedPct}%</div>
                      <div className="text-[10px] text-slate-400">Watched</div>
                    </div>
                  )}

                  <Link
                    href={`/dashboard/watch/${vid.id}`}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm ${
                      isCompleted
                        ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                        : "bg-[#1668FF] hover:bg-[#0D56DF] text-white shadow-blue-500/20"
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
