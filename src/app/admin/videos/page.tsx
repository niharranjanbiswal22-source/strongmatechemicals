"use client";

import React, { useEffect, useState } from "react";
import {
  Video,
  Plus,
  Play,
  Upload,
  Pencil,
  Trash2,
  Clock,
  X,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { formatDuration } from "@/lib/utils";

interface VideoItem {
  id: string;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string | null;
  duration: number;
  completionThreshold: number;
  orderIndex: number;
  status: string;
  createdAt: string;
  _count?: {
    videoProgress: number;
  };
}

export default function AdminVideosPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [duration, setDuration] = useState(300);
  const [completionThreshold, setCompletionThreshold] = useState(90);
  const [orderIndex, setOrderIndex] = useState(1);

  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const getYouTubeThumbnail = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11
      ? `https://img.youtube.com/vi/${match[2]}/hqdefault.jpg`
      : "";
  };

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/videos");
      const data = await res.json();
      if (data.videos) setVideos(data.videos);
    } catch (e) {
      console.error(e);
      setError("Failed to load training videos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const openAddModal = () => {
    setEditingVideoId(null);
    setTitle("");
    setDescription("");
    setVideoUrl("");
    setThumbnailUrl("");
    setDuration(300);
    setCompletionThreshold(90);
    setOrderIndex(videos.length + 1);
    setError(null);
    setShowModal(true);
  };

  const openEditModal = (vid: VideoItem) => {
    setEditingVideoId(vid.id);
    setTitle(vid.title);
    setDescription(vid.description || "");
    setVideoUrl(vid.videoUrl);
    setThumbnailUrl(vid.thumbnailUrl || "");
    setDuration(vid.duration || 300);
    setCompletionThreshold(vid.completionThreshold || 90);
    setOrderIndex(vid.orderIndex || 1);
    setError(null);
    setShowModal(true);
  };

  const uploadVideoChunked = async (
    file: File,
    cloudName: string,
    uploadPreset: string,
    onProgress: (percent: number) => void
  ): Promise<{ secure_url: string; duration?: number }> => {
    if (file.size <= 6 * 1024 * 1024) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", uploadPreset);

        xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, true);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            onProgress(Math.round((e.loaded / e.total) * 100));
          }
        };

        xhr.onload = () => {
          try {
            const data = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
              resolve({
                secure_url: data.secure_url,
                duration: data.duration ? Math.round(data.duration) : 300,
              });
            } else {
              reject(new Error(data.error?.message || `Upload failed (${xhr.status})`));
            }
          } catch {
            reject(new Error("Upload failed. Try pasting a YouTube or video URL."));
          }
        };

        xhr.onerror = () => reject(new Error("Network error during upload."));
        xhr.send(formData);
      });
    }

    const chunkSize = 5 * 1024 * 1024;
    const totalChunks = Math.ceil(file.size / chunkSize);
    const uniqueUploadId = `cld_upload_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    let finalSecureUrl = "";
    let finalDuration = 300;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, file.size);
      const chunk = file.slice(start, end);

      const formData = new FormData();
      formData.append("file", chunk);
      formData.append("upload_preset", uploadPreset);

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, true);
        xhr.setRequestHeader("Content-Range", `bytes ${start}-${end - 1}/${file.size}`);
        xhr.setRequestHeader("X-Unique-Upload-Id", uniqueUploadId);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const chunkProgress = e.loaded / e.total;
            onProgress(Math.round(((i + chunkProgress) / totalChunks) * 100));
          }
        };

        xhr.onload = () => {
          try {
            const data = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300) {
              if (data.secure_url) {
                finalSecureUrl = data.secure_url;
                if (data.duration) finalDuration = Math.round(data.duration);
              }
              resolve();
            } else {
              reject(new Error(data.error?.message || `Chunk ${i + 1} failed`));
            }
          } catch {
            reject(new Error(`Failed to process chunk ${i + 1}`));
          }
        };

        xhr.onerror = () => reject(new Error("Network error during chunk upload."));
        xhr.send(formData);
      });

      onProgress(Math.round(((i + 1) / totalChunks) * 100));
    }

    if (!finalSecureUrl) {
      throw new Error("Upload completed but URL missing.");
    }

    return { secure_url: finalSecureUrl, duration: finalDuration };
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 100 * 1024 * 1024) {
      const sizeInMB = (file.size / (1024 * 1024)).toFixed(0);
      setError(
        `File size is ${sizeInMB} MB (Cloudinary free single upload limit is 100 MB). Upload to YouTube as Unlisted and paste the link below.`
      );
      return;
    }

    setUploadingFile(true);
    setUploadProgress(0);
    setError(null);

    try {
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "y2m5kubk";
      const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "strongmate_videos";

      const data = await uploadVideoChunked(file, cloudName, uploadPreset, setUploadProgress);
      setVideoUrl(data.secure_url);
      if (data.duration) setDuration(Math.round(data.duration));
      if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
    } catch (err: any) {
      setError(err.message || "Upload failed.");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const finalThumbnail = thumbnailUrl || getYouTubeThumbnail(videoUrl);
      const isEdit = Boolean(editingVideoId);

      const res = await fetch("/api/admin/videos", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEdit ? { id: editingVideoId } : {}),
          title,
          description,
          videoUrl,
          thumbnailUrl: finalThumbnail,
          duration,
          completionThreshold,
          orderIndex,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to save video");
      }

      setShowModal(false);
      setStatusMsg(isEdit ? "Video updated successfully!" : "New video added successfully!");
      setTimeout(() => setStatusMsg(null), 3500);
      fetchVideos();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVideo = async (vid: VideoItem) => {
    if (!confirm(`Delete "${vid.title}"? This will remove it from candidate training.`)) return;

    setDeletingId(vid.id);
    try {
      const res = await fetch(`/api/admin/videos?id=${encodeURIComponent(vid.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to delete video");
      }
      setStatusMsg("Video removed.");
      setTimeout(() => setStatusMsg(null), 3000);
      fetchVideos();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header matching Candidate Training Videos */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2">
            <Video className="w-7 h-7 text-[#1668FF]" /> Training Videos (Edit Mode)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage all frontend training videos directly — add, edit links/thumbnails, or reorder anytime.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-5 py-2.5 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 shrink-0"
        >
          <Plus className="w-4 h-4" /> Add New Video
        </button>
      </div>

      {statusMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {statusMsg}
        </div>
      )}

      {error && !showModal && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-semibold">
          ⚠️ {error}
        </div>
      )}

      {/* Video Cards List matching Frontend Candidate View + Edit Controls */}
      {loading ? (
        <div className="bg-white border border-blue-100 rounded-2xl p-12 text-center text-slate-400 text-xs">
          <div className="w-8 h-8 border-4 border-[#1668FF] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading training videos...
        </div>
      ) : (
        <div className="space-y-3">
          {videos.length > 0 ? (
            videos.map((vid, idx) => (
              <div
                key={vid.id}
                className="bg-white border border-blue-100 hover:border-blue-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {vid.thumbnailUrl ? (
                    <div className="relative w-24 sm:w-28 h-16 rounded-xl overflow-hidden bg-slate-100 border border-blue-100 shrink-0">
                      <img
                        src={vid.thumbnailUrl}
                        alt={vid.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-900/25 flex items-center justify-center">
                        <Play className="w-4 h-4 text-white fill-current" />
                      </div>
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0">
                      <Play className="w-5 h-5 fill-current" />
                    </div>
                  )}

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#1668FF]">
                        VIDEO {vid.orderIndex || idx + 1}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {vid._count?.videoProgress || 0} Views
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 truncate">{vid.title}</h3>
                    {vid.description && (
                      <p className="text-xs text-slate-500 line-clamp-1">{vid.description}</p>
                    )}
                    <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-3 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {formatDuration(vid.duration || 300)}
                      </span>
                      <span>Req: {vid.completionThreshold || 90}%</span>
                      <a
                        href={vid.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#1668FF] hover:underline inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" /> Video Link
                      </a>
                    </div>
                  </div>
                </div>

                {/* Edit / Delete Buttons */}
                <div className="flex items-center justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <button
                    type="button"
                    onClick={() => openEditModal(vid)}
                    className="px-3.5 py-2 bg-[#EEF4FF] hover:bg-[#1668FF] text-[#1668FF] hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === vid.id}
                    onClick={() => handleDeleteVideo(vid)}
                    className="px-3 py-2 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white border border-blue-100 rounded-2xl p-10 text-center text-xs text-slate-500">
              No training videos added yet. Click &quot;Add New Video&quot; above to publish Video 1.
            </div>
          )}
        </div>
      )}

      {/* Light Fast Add / Edit Video Modal (No Course / Module dropdowns) */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white border border-blue-100 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Video className="w-5 h-5 text-[#1668FF]" />
                {editingVideoId ? "Edit Training Video" : "Add New Training Video"}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleSaveVideo} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">Video Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1. Strongmate Chemicals Introduction"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-[#1668FF]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order #</label>
                  <input
                    type="number"
                    min={1}
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(Number(e.target.value))}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono focus:outline-none focus:border-[#1668FF]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Video Link / URL (YouTube, Google Drive, or MP4) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://youtu.be/... or https://.../video.mp4"
                  value={videoUrl}
                  onChange={(e) => {
                    const newUrl = e.target.value;
                    setVideoUrl(newUrl);
                    if (!thumbnailUrl) {
                      const ytThumb = getYouTubeThumbnail(newUrl);
                      if (ytThumb) setThumbnailUrl(ytThumb);
                    }
                  }}
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono text-xs focus:outline-none focus:border-[#1668FF]"
                />
              </div>

              {/* Optional Local Upload */}
              <div className="bg-[#F4F8FF] border border-blue-100 p-3 rounded-2xl space-y-1.5">
                <label className="block font-semibold text-slate-700 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-[#1668FF]" /> Or Upload Video File (up to 100MB):
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/quicktime"
                  onChange={handleFileChange}
                  disabled={uploadingFile}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#1668FF] file:text-white hover:file:bg-[#0D56DF] cursor-pointer"
                />
                {uploadingFile && (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[11px] text-[#1668FF] font-semibold">
                      <span>Uploading video...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full bg-blue-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-[#1668FF] h-full rounded-full transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Thumbnail / Poster Image URL (Optional)
                </label>
                <input
                  type="text"
                  placeholder="https://.../cover.jpg (Auto-filled for YouTube links)"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono text-xs focus:outline-none focus:border-[#1668FF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Duration (Seconds)</label>
                  <input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono focus:outline-none focus:border-[#1668FF]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Required Watch %</label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={completionThreshold}
                    onChange={(e) => setCompletionThreshold(Number(e.target.value))}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono focus:outline-none focus:border-[#1668FF]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description of this training video..."
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-[#1668FF]"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingFile}
                  className="px-5 py-2 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl font-bold shadow disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingVideoId ? "Save Changes" : "Publish Video"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
