import React from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import CertificateCard from "@/components/CertificateCard";
import { Award, Lock, PlayCircle, ArrowRight, CheckCircle2 } from "lucide-react";

export default async function LearnerCertificatesPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const certificates = await db.certificate.findMany({
    where: { userId: user.id },
    include: {
      course: true,
    },
    orderBy: { issueDate: "desc" },
  });

  const enrollments = await db.enrollment.findMany({
    where: { userId: user.id },
    include: {
      course: {
        include: {
          modules: {
            include: {
              videos: true,
            },
          },
        },
      },
    },
  });

  const certificateCourseIds = new Set(certificates.map((c) => c.courseId));
  const pendingEnrollments = enrollments.filter((e) => !certificateCourseIds.has(e.courseId));

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2">
          <Award className="w-7 h-7 text-[#1668FF]" /> Training Completion Certificate
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Your official SCPL certificate generates automatically once all 10 training videos are completed.
        </p>
      </div>

      {/* Granted Certificates */}
      {certificates.length > 0 && (
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Granted & Verified Certificate ({certificates.length})
          </h2>
          <div className="space-y-8">
            {certificates.map((cert) => (
              <CertificateCard
                key={cert.id}
                certificateId={cert.certificateId}
                learnerName={user.name}
                empId={user.empId}
                courseTitle={cert.course.title}
                issueDate={cert.issueDate}
                qrCodeData={cert.qrCodeData}
              />
            ))}
          </div>
        </div>
      )}

      {/* Pending Certificates */}
      {pendingEnrollments.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-blue-100">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#FF8552]" /> Certificate Progress
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingEnrollments.map((item) => {
              const videoCount = item.course.modules.reduce((sum, m) => sum + m.videos.length, 0);

              return (
                <div
                  key={item.id}
                  className="bg-white border border-blue-100 rounded-2xl p-6 space-y-4 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-[#FFF6F0] text-[#FF8552] text-[10px] font-bold flex items-center gap-1">
                      <Lock className="w-3 h-3" /> COMPLETE VIDEOS TO UNLOCK
                    </span>
                    <span className="text-xs font-mono font-bold text-[#1668FF]">{item.progress}%</span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{item.course.title}</h3>

                  <div className="space-y-1.5">
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#1668FF] h-full rounded-full transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Complete all {videoCount} training videos to unlock your certificate.
                    </div>
                  </div>

                  <Link
                    href="/dashboard"
                    className="w-full py-2.5 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>Watch Remaining Videos ({item.progress}% Done)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
