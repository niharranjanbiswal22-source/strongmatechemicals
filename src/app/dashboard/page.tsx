import React from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Award, Clock, Play, CheckCircle2, ArrowRight, PlayCircle } from "lucide-react";
import { formatDuration } from "@/lib/utils";

export default async function CandidateDashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  // Ensure user is enrolled in all published courses
  const publishedCourses = await db.course.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { createdAt: "asc" },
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
    },
  });

  for (const c of publishedCourses) {
    await db.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: user.id,
          courseId: c.id,
        },
      },
      create: {
        userId: user.id,
        courseId: c.id,
        status: "ENROLLED",
        progress: 0,
      },
      update: {},
    });
  }

  // Flatten all training videos in order
  const allVideos = publishedCourses.flatMap((course) =>
    course.modules.flatMap((mod) =>
      mod.videos.map((vid) => ({
        ...vid,
        courseId: course.id,
        courseTitle: course.title,
      }))
    )
  );

  const totalVideos = allVideos.length;
  const completedVideosCount = allVideos.filter((v) => v.videoProgress[0]?.isCompleted).length;
  const overallProgressPercent = totalVideos > 0 ? Math.round((completedVideosCount / totalVideos) * 100) : 0;

  // Check if certificate already issued (or auto-issue if 100% completed)
  let certificates = await db.certificate.findMany({
    where: { userId: user.id },
    orderBy: { issueDate: "desc" },
  });

  if (totalVideos > 0 && completedVideosCount >= totalVideos && certificates.length === 0 && publishedCourses[0]) {
    const certId = `SMC-QP-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    const newCert = await db.certificate.upsert({
      where: {
        userId_courseId: {
          userId: user.id,
          courseId: publishedCourses[0].id,
        },
      },
      create: {
        certificateId: certId,
        userId: user.id,
        courseId: publishedCourses[0].id,
        qrCodeData: `https://strongmatechemicals.com/verify-certificate?id=${certId}`,
      },
      update: {},
    });
    certificates = [newCert];
  }

  const hasCertificate = certificates.length > 0 || (totalVideos > 0 && completedVideosCount >= totalVideos);
  const nextUnwatchedVideo = allVideos.find((v) => !v.videoProgress[0]?.isCompleted) || allVideos[0];

  return (
    <div className="space-y-6">
      {/* Welcome & Overall Progress Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-red-950/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-950/80 text-red-400 border border-red-800/60 text-[11px] font-bold uppercase tracking-wider">
              Candidate Training Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome, {user.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Complete all <strong className="text-white">{totalVideos} training videos</strong> below to unlock your official certificate.
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 sm:p-5 text-center min-w-[220px]">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Training Progress ({completedVideosCount}/{totalVideos} Videos)
            </div>
            <div className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-amber-400 font-mono">
              {overallProgressPercent}%
            </div>
            <div className="w-full bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-red-600 to-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${overallProgressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Certificate Status Banner */}
      {hasCertificate ? (
        <div className="bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-500/40 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-900/60 border border-emerald-600/50 flex items-center justify-center text-emerald-400 shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-emerald-300">
                Training Completed! Your Certificate is Ready
              </h2>
              <p className="text-xs text-slate-300">
                You have watched all {totalVideos} training videos. Click below to view and download your certificate.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/certificates"
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 shadow"
          >
            <Award className="w-4 h-4" />
            <span>VIEW & DOWNLOAD CERTIFICATE</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950/70 border border-amber-700/50 flex items-center justify-center text-amber-400 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Certificate Unlocks After {totalVideos} Training Videos
              </h2>
              <p className="text-xs text-slate-400">
                {totalVideos - completedVideosCount} video(s) remaining to generate your official certificate.
              </p>
            </div>
          </div>

          {nextUnwatchedVideo && (
            <Link
              href={`/dashboard/watch/${nextUnwatchedVideo.id}`}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 shadow"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>CONTINUE WATCHING</span>
            </Link>
          )}
        </div>
      )}

      {/* 10 Training Videos List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <PlayCircle className="w-5 h-5 text-red-500" /> Training Videos ({completedVideosCount}/{totalVideos})
          </h2>
        </div>

        <div className="space-y-3">
          {allVideos.length > 0 ? (
            allVideos.map((vid, idx) => {
              const vp = vid.videoProgress[0];
              const isCompleted = vp?.isCompleted || false;
              const watchedPct = vp?.watchedPercentage || 0;

              return (
                <div
                  key={vid.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-700 transition"
                >
                  <div className="flex items-start gap-3.5">
                    {vid.thumbnailUrl ? (
                      <div className="relative w-28 h-16 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shrink-0">
                        <img
                          src={vid.thumbnailUrl}
                          alt={vid.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          {isCompleted ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-400 fill-black/60" />
                          ) : (
                            <Play className="w-5 h-5 text-white fill-current" />
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-red-950/80 border border-red-800/60 flex items-center justify-center text-red-400 shrink-0">
                        {isCompleted ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                        ) : (
                          <Play className="w-5 h-5 fill-current" />
                        )}
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          VIDEO {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                        </span>
                        {isCompleted && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                            COMPLETED ✓
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white">{vid.title}</h3>
                      {vid.description && (
                        <p className="text-xs text-slate-400 line-clamp-1">{vid.description}</p>
                      )}
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 pt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>{formatDuration(vid.duration)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    {watchedPct > 0 && !isCompleted && (
                      <div className="text-right">
                        <div className="text-xs font-mono font-bold text-amber-400">{watchedPct}%</div>
                        <div className="text-[10px] text-slate-400">Watched</div>
                      </div>
                    )}

                    <Link
                      href={`/dashboard/watch/${vid.id}`}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow ${
                        isCompleted
                          ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                          : "bg-red-600 hover:bg-red-500 text-white shadow-red-950/40"
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isCompleted ? "REWATCH" : watchedPct > 0 ? "RESUME" : "WATCH VIDEO"}</span>
                    </Link>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
              No training videos available yet. Please check back soon.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
