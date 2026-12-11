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
      {/* Welcome & Overall Progress Hero Banner (Matching Reference Royal Blue Accent) */}
      <div className="bg-gradient-to-br from-[#2B7BFF] to-[#1158D6] rounded-3xl p-6 sm:p-8 shadow-xl shadow-blue-500/20 text-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-white/20 backdrop-blur text-white text-[11px] font-bold uppercase tracking-wider">
              Candidate Training Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome, {user.name}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100">
              Complete all <strong className="text-white">{totalVideos} training videos</strong> below to unlock your official certificate.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 text-center min-w-[220px] shadow-lg text-slate-900">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Progress ({completedVideosCount}/{totalVideos} Videos)
            </div>
            <div className="text-3xl font-extrabold text-[#1668FF] font-mono">
              {overallProgressPercent}%
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#2B7BFF] to-[#1668FF] h-full rounded-full transition-all duration-500"
                style={{ width: `${overallProgressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Certificate Status Banner */}
      {hasCertificate ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-emerald-900">
                Training Completed! Your Certificate is Ready
              </h2>
              <p className="text-xs text-emerald-700">
                You have watched all {totalVideos} training videos. Click below to view and download your certificate.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/certificates"
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 shadow-md shadow-emerald-600/20"
          >
            <Award className="w-4 h-4" />
            <span>VIEW & DOWNLOAD CERTIFICATE</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Certificate Unlocks After {totalVideos} Training Videos
              </h2>
              <p className="text-xs text-slate-500">
                {totalVideos - completedVideosCount} video(s) remaining to generate your official certificate.
              </p>
            </div>
          </div>

          {nextUnwatchedVideo && (
            <Link
              href={`/dashboard/watch/${nextUnwatchedVideo.id}`}
              className="px-4 py-2.5 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 shadow-md shadow-blue-500/20"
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
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <PlayCircle className="w-5 h-5 text-[#1668FF]" /> Training Videos ({completedVideosCount}/{totalVideos})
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
                  className="bg-white border border-blue-100/80 hover:border-blue-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex items-start gap-3.5">
                    {vid.thumbnailUrl ? (
                      <div className="relative w-28 h-16 rounded-xl overflow-hidden bg-slate-100 border border-blue-100 shrink-0">
                        <img
                          src={vid.thumbnailUrl}
                          alt={vid.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-slate-900/30 flex items-center justify-center">
                          {isCompleted ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-400 fill-slate-900/60" />
                          ) : (
                            <Play className="w-5 h-5 text-white fill-current" />
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0">
                        {isCompleted ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                        ) : (
                          <Play className="w-5 h-5 fill-current" />
                        )}
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#1668FF]">
                          VIDEO {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                        </span>
                        {isCompleted && (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            COMPLETED ✓
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{vid.title}</h3>
                      {vid.description && (
                        <p className="text-xs text-slate-500 line-clamp-1">{vid.description}</p>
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
                        <div className="text-xs font-mono font-bold text-[#1668FF]">{watchedPct}%</div>
                        <div className="text-[10px] text-slate-400">Watched</div>
                      </div>
                    )}

                    <Link
                      href={`/dashboard/watch/${vid.id}`}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm ${
                        isCompleted
                          ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                          : "bg-[#1668FF] hover:bg-[#0D56DF] text-white shadow-blue-500/20"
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
            <div className="bg-white border border-blue-100 rounded-2xl p-8 text-center text-xs text-slate-500">
              No training videos available yet. Please check back soon.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
