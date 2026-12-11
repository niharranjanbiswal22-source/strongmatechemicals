"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  FastForward,
  Award,
  ArrowRight,
} from "lucide-react";

function getEmbedInfo(url: string): { isEmbed: boolean; isYouTube: boolean; embedUrl: string } {
  if (!url) return { isEmbed: false, isYouTube: false, embedUrl: "" };

  // YouTube Links
  if (url.includes("youtube.com") || url.includes("youtu.be")) {
    let videoId = "";
    if (url.includes("youtu.be/")) {
      videoId = url.split("youtu.be/")[1]?.split("?")[0];
    } else if (url.includes("watch?v=")) {
      videoId = url.split("watch?v=")[1]?.split("&")[0];
    } else if (url.includes("embed/")) {
      videoId = url.split("embed/")[1]?.split("?")[0];
    }
    if (videoId) {
      return {
        isEmbed: true,
        isYouTube: true,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`,
      };
    }
  }

  // Google Drive Links
  if (url.includes("drive.google.com")) {
    const fileId = url.match(/\/d\/([^/]+)/)?.[1];
    if (fileId) {
      return {
        isEmbed: true,
        isYouTube: false,
        embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      };
    }
  }

  // Vimeo Links
  if (url.includes("vimeo.com")) {
    const vimeoId = url.split("vimeo.com/")[1]?.split("?")[0];
    if (vimeoId) {
      return {
        isEmbed: true,
        isYouTube: false,
        embedUrl: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`,
      };
    }
  }

  return { isEmbed: false, isYouTube: false, embedUrl: url };
}

interface VideoPlayerProps {
  videoId: string;
  videoTitle: string;
  initialPosition?: number;
  initialWatchedPercent?: number;
  initialCompleted?: boolean;
  videoDuration?: number;
  completionThreshold?: number;
  posterUrl?: string;
  nextVideoId?: string;
  onCompleted?: () => void;
}

export default function VideoPlayer({
  videoId,
  videoTitle,
  initialPosition = 0,
  initialWatchedPercent = 0,
  initialCompleted = false,
  videoDuration = 300,
  completionThreshold = 90,
  posterUrl,
  nextVideoId,
  onCompleted,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(videoDuration || 0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [resumePrompt, setResumePrompt] = useState<number | null>(
    initialPosition > 10 && !initialCompleted ? initialPosition : null
  );

  const [watchedPercent, setWatchedPercent] = useState(initialWatchedPercent);
  const [isCompleted, setIsCompleted] = useState(initialCompleted);
  const [courseCompleted, setCourseCompleted] = useState(false);
  const [markingComplete, setMarkingComplete] = useState(false);

  const syncProgress = useCallback(
    async (pos: number, dur: number) => {
      try {
        const res = await fetch("/api/videos/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            videoId,
            lastPosition: pos,
            totalDuration: dur || videoDuration || 300,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setWatchedPercent(data.videoProgress.watchedPercentage);
          if (data.videoProgress.isCompleted) {
            setIsCompleted(true);
            if (onCompleted) onCompleted();
          }
          if (data.isCourseCompleted || data.certificateGenerated) {
            setCourseCompleted(true);
          }
        }
      } catch (e) {
        console.error("Progress sync failed", e);
      }
    },
    [videoId, videoDuration, onCompleted]
  );

  // Fetch stream authorization on mount
  useEffect(() => {
    async function fetchStreamToken() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch("/api/videos/signed-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ videoId }),
        });

        const data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error || "Failed to load training video");
        }

        setStreamUrl(data.streamUrl);
      } catch (err: any) {
        setError(err.message || "Unable to load training video.");
      } finally {
        setLoading(false);
      }
    }

    fetchStreamToken();
  }, [videoId]);

  const embedInfo = streamUrl ? getEmbedInfo(streamUrl) : { isEmbed: false, isYouTube: false, embedUrl: "" };

  // Direct HTML5 Video: Periodic Progress Sync
  useEffect(() => {
    if (!isPlaying || embedInfo.isEmbed) return;

    const interval = setInterval(() => {
      if (videoRef.current && duration > 0) {
        syncProgress(videoRef.current.currentTime, duration);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isPlaying, duration, embedInfo.isEmbed, syncProgress]);

  // Embedded YouTube / Drive / Vimeo Progress Tracking
  useEffect(() => {
    if (!embedInfo.isEmbed || !streamUrl) return;

    const handleMessage = (event: MessageEvent) => {
      if (typeof event.data !== "string") return;
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.event === "infoDelivery" && parsed.info) {
          const ytTime = parsed.info.currentTime;
          const ytDur = parsed.info.duration || videoDuration || 300;
          const ytState = parsed.info.playerState;

          if (typeof ytTime === "number" && ytDur > 0) {
            setCurrentTime(ytTime);
            setDuration(ytDur);
            if (ytState === 0) {
              // Video ended
              syncProgress(ytDur, ytDur);
            }
          }
        }
      } catch {
        // Ignore non-JSON postMessage events
      }
    };

    window.addEventListener("message", handleMessage);

    // Periodic active watch sync every 5 seconds for embeds
    let elapsed = initialPosition || 0;
    const targetDur = videoDuration || 300;
    const timer = setInterval(() => {
      if (!document.hidden) {
        elapsed = Math.min(targetDur, elapsed + 5);
        syncProgress(elapsed, targetDur);
      }
    }, 5000);

    return () => {
      window.removeEventListener("message", handleMessage);
      clearInterval(timer);
    };
  }, [embedInfo.isEmbed, streamUrl, videoDuration, initialPosition, syncProgress]);

  const handleMarkComplete = async () => {
    setMarkingComplete(true);
    const targetDur = duration || videoDuration || 300;
    await syncProgress(targetDur, targetDur);
    setMarkingComplete(false);
  };

  const handlePlayPause = () => {
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
      syncProgress(videoRef.current.currentTime, duration);
    } else {
      videoRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((e) => console.log("Playback blocked", e));
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (videoRef.current) {
      videoRef.current.volume = val;
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    if (isMuted) {
      videoRef.current.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      videoRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => console.log(err));
    } else {
      document.exitFullscreen().catch((err) => console.log(err));
    }
  };

  const changePlaybackSpeed = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const handleResumeClick = (position: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = position;
    }
    setResumePrompt(null);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  if (loading) {
    return (
      <div className="w-full aspect-video bg-slate-950 rounded-2xl flex flex-col items-center justify-center p-6 border border-slate-800 text-white">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="font-semibold text-sm text-slate-300">Loading {videoTitle}...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full aspect-video bg-slate-950 rounded-2xl flex flex-col items-center justify-center p-6 border border-red-900/50 text-white text-center">
        <div className="w-12 h-12 bg-red-950/80 rounded-full flex items-center justify-center text-red-500 mb-3 border border-red-700">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h4 className="text-lg font-bold text-red-400 mb-1">Video Load Error</h4>
        <p className="text-sm text-slate-300 max-w-md">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold flex items-center gap-2 border border-slate-700 transition"
        >
          <RotateCcw className="w-4 h-4" /> Refresh Video
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Main Video Container */}
      <div
        ref={containerRef}
        onContextMenu={(e) => e.preventDefault()}
        className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-slate-800 select-none group"
      >
        {/* Resume Prompt for MP4 videos */}
        {resumePrompt !== null && !isPlaying && !embedInfo.isEmbed && (
          <div className="absolute top-4 left-4 right-4 z-40 bg-slate-900/90 backdrop-blur-md border border-red-500/50 rounded-xl p-3 text-white flex flex-wrap items-center justify-between gap-3 shadow-xl">
            <div className="flex items-center gap-2 text-xs md:text-sm">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span>
                Resume from <strong className="text-red-400">{formatTime(resumePrompt)}</strong>?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleResumeClick(resumePrompt)}
                className="px-3 py-1 bg-red-600 hover:bg-red-500 rounded-lg text-xs font-bold text-white transition"
              >
                CONTINUE
              </button>
              <button
                onClick={() => handleResumeClick(0)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold text-slate-300 border border-slate-700"
              >
                START OVER
              </button>
            </div>
          </div>
        )}

        {/* Video Element or iFrame Embed */}
        {streamUrl &&
          (embedInfo.isEmbed ? (
            <div className="relative w-full h-full overflow-hidden rounded-2xl bg-black">
              <iframe
                ref={iframeRef}
                src={embedInfo.embedUrl}
                onLoad={() => {
                  if (embedInfo.isYouTube && iframeRef.current?.contentWindow) {
                    iframeRef.current.contentWindow.postMessage(
                      JSON.stringify({ event: "listening" }),
                      "*"
                    );
                  }
                }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-[calc(100%+120px)] -mt-[58px] -mb-[62px] border-0 rounded-2xl scale-[1.03] transform transition-transform"
              />
            </div>
          ) : (
            <video
              ref={videoRef}
              src={streamUrl}
              poster={posterUrl || undefined}
              playsInline
              controlsList="nodownload noremoteplayback noplaybackrate"
              disablePictureInPicture
              onTimeUpdate={() => {
                if (videoRef.current) {
                  setCurrentTime(videoRef.current.currentTime);
                }
              }}
              onLoadedMetadata={() => {
                if (videoRef.current) {
                  setDuration(videoRef.current.duration);
                }
              }}
              onEnded={() => {
                setIsPlaying(false);
                if (videoRef.current) {
                  syncProgress(videoRef.current.duration, videoRef.current.duration);
                }
              }}
              onClick={handlePlayPause}
              className="w-full h-full object-contain cursor-pointer"
            />
          ))}

        {/* Custom Controls Bar (for direct video files) */}
        {streamUrl && !embedInfo.isEmbed && (
          <div className="absolute bottom-0 inset-x-0 z-30 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 transition-opacity duration-300 opacity-90 group-hover:opacity-100">
            <div className="relative w-full mb-3 flex items-center">
              <input
                type="range"
                min={0}
                max={duration || 100}
                value={currentTime}
                onChange={handleSeek}
                className="w-full h-1.5 bg-slate-700/80 rounded-lg appearance-none cursor-pointer accent-red-600 hover:accent-red-500 transition-all"
              />
            </div>

            <div className="flex items-center justify-between text-white text-xs md:text-sm">
              <div className="flex items-center gap-3">
                <button
                  onClick={handlePlayPause}
                  className="w-9 h-9 rounded-xl bg-red-600 hover:bg-red-500 text-white flex items-center justify-center transition shadow-lg shrink-0"
                >
                  {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                </button>

                <div className="flex items-center gap-2">
                  <button onClick={toggleMute} className="text-slate-300 hover:text-white transition">
                    {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-16 h-1 bg-slate-700 rounded appearance-none accent-slate-200 cursor-pointer hidden sm:block"
                  />
                </div>

                <div className="text-xs text-slate-300 font-mono tracking-wider ml-1">
                  <span>{formatTime(currentTime)}</span> / <span>{formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative flex items-center gap-1 text-xs text-slate-300 bg-slate-900/80 border border-slate-700 px-2 py-1 rounded-lg">
                  <FastForward className="w-3.5 h-3.5 text-red-400" />
                  <select
                    value={playbackRate}
                    onChange={(e) => changePlaybackSpeed(parseFloat(e.target.value))}
                    className="bg-transparent text-white border-none outline-none cursor-pointer text-xs font-semibold"
                  >
                    <option value="1" className="bg-slate-900">1.0x</option>
                    <option value="1.25" className="bg-slate-900">1.25x</option>
                    <option value="1.5" className="bg-slate-900">1.5x</option>
                  </select>
                </div>

                <button onClick={toggleFullscreen} className="text-slate-300 hover:text-white transition">
                  <Maximize className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Video Progress & Completion Bar Below Player */}
      <div className="bg-white border border-blue-100 rounded-2xl p-3.5 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div>
            Watched: <strong className="text-[#1668FF] font-mono">{watchedPercent}%</strong> / {completionThreshold}% required
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isCompleted ? (
            <div className="flex items-center gap-1.5 text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Video Completed ✓
            </div>
          ) : embedInfo.isEmbed ? (
            <button
              type="button"
              onClick={handleMarkComplete}
              disabled={markingComplete}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition flex items-center gap-1.5 disabled:opacity-50 shadow-sm"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{markingComplete ? "Saving..." : "Mark Video Completed"}</span>
            </button>
          ) : (
            <span className="text-[#FF8552] text-[11px] font-semibold bg-[#FFF6F0] border border-orange-100 px-3 py-1 rounded-full">
              Watch {completionThreshold}% to complete
            </span>
          )}

          {nextVideoId && (
            <Link
              href={`/dashboard/watch/${nextVideoId}`}
              className="px-3.5 py-1.5 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <span>Next Video</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Celebratory Certificate Banner if all 10 videos are now complete */}
      {courseCompleted && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5 text-emerald-900 text-xs sm:text-sm font-bold">
            <Award className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Congratulations! You completed all training videos. Your certificate has been generated!</span>
          </div>
          <Link
            href="/dashboard/certificates"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
          >
            <span>Download Certificate</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
