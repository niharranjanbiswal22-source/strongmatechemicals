import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import VideoPlayer from "@/components/VideoPlayer";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";

export default async function WatchVideoPage({
  params,
}: {
  params: Promise<{ videoId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { videoId } = await params;

  const video = await db.video.findUnique({
    where: { id: videoId },
    include: {
      module: {
        include: {
          course: {
            include: {
              modules: {
                orderBy: { orderIndex: "asc" },
                include: {
                  videos: {
                    orderBy: { orderIndex: "asc" },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!video) notFound();

  const videoProgress = await db.videoProgress.findUnique({
    where: {
      userId_videoId: {
        userId: user.id,
        videoId: video.id,
      },
    },
  });

  const allVideos = video.module.course.modules.flatMap((m) => m.videos);
  const currentIndex = allVideos.findIndex((v) => v.id === video.id);
  const prevVideo = currentIndex > 0 ? allVideos[currentIndex - 1] : null;
  const nextVideo = currentIndex >= 0 && currentIndex < allVideos.length - 1 ? allVideos[currentIndex + 1] : null;

  const initialPos = videoProgress?.lastPosition || 0;

  return (
    <div className="space-y-6">
      {/* Top Back & Lesson Counter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white transition bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-800"
        >
          <ArrowLeft className="w-4 h-4" /> Back to All Training Videos
        </Link>

        <div className="flex items-center gap-2 text-xs text-slate-300 font-mono bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full">
          <span>
            Video {currentIndex + 1} of {allVideos.length}
          </span>
          {videoProgress?.isCompleted && (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          )}
        </div>
      </div>

      {/* Main Player Component */}
      <div className="space-y-4">
        <VideoPlayer
          videoId={video.id}
          videoTitle={video.title}
          initialPosition={initialPos}
          initialWatchedPercent={videoProgress?.watchedPercentage || 0}
          initialCompleted={videoProgress?.isCompleted || false}
          videoDuration={video.duration}
          completionThreshold={video.completionThreshold}
          posterUrl={video.thumbnailUrl || undefined}
          nextVideoId={nextVideo?.id}
        />

        {/* Video Info Card + Prev/Next Controls */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <span className="text-xs font-bold text-red-400 uppercase tracking-widest">
                {video.module.course.title}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-white mt-1">
                {video.title}
              </h1>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {video.description || "Training video lesson."}
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80">
            {prevVideo ? (
              <Link
                href={`/dashboard/watch/${prevVideo.id}`}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Previous Video
              </Link>
            ) : (
              <div />
            )}

            {nextVideo ? (
              <Link
                href={`/dashboard/watch/${nextVideo.id}`}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow"
              >
                <span>Next Video</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                href="/dashboard/certificates"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow"
              >
                <span>Go to My Certificate</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
