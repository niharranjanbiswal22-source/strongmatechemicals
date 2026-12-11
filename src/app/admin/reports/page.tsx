"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, Download, Award, Clock } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface CandidateReport {
  id: string;
  empId: string;
  name: string;
  email: string;
  role: string;
  progress: number;
  status: string;
  certificateId?: string;
  joinedAt: string;
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<CandidateReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchReports() {
      try {
        setLoading(true);
        const res = await fetch("/api/admin/users");
        const data = await res.json();
        if (data.users) {
          const list: CandidateReport[] = data.users
            .filter((u: any) => u.role === "LEARNER")
            .map((u: any) => {
              const latestEnrollment = u.enrollments?.[0];
              const latestCert = u.certificates?.[0];
              const progress = latestCert ? 100 : latestEnrollment?.progress || 0;
              const status = latestCert || latestEnrollment?.status === "COMPLETED" ? "COMPLETED" : "IN PROGRESS";
              return {
                id: u.id,
                empId: u.empId,
                name: u.name,
                email: u.email,
                role: u.role,
                progress,
                status,
                certificateId: latestCert?.certificateId,
                joinedAt: u.createdAt,
              };
            });
          setReports(list);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }

    fetchReports();
  }, []);

  const handleExportCSV = () => {
    let csv = "Candidate Name,Candidate ID,Email,Progress %,Status,Certificate ID,Joined Date\n";
    reports.forEach((r) => {
      csv += `"${r.name}","${r.empId}","${r.email}",${r.progress}%,"${r.status}","${r.certificateId || "Not Issued"}","${formatDate(r.joinedAt)}"\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `SCPL-Training-Report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-[#1668FF]" /> Candidate Progress Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Track video completion progress and issued certificates across all candidates.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 shrink-0"
        >
          <Download className="w-4 h-4" /> Export CSV Report
        </button>
      </div>

      {loading ? (
        <div className="bg-white border border-blue-100 rounded-2xl p-10 text-center text-xs text-slate-400">
          Loading candidate reports...
        </div>
      ) : (
        <>
          {/* Mobile Report Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {reports.map((r) => (
              <div
                key={r.id}
                className="bg-white border border-blue-100 rounded-2xl p-4 space-y-2.5 shadow-sm text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{r.name}</div>
                    <div className="text-slate-500">{r.email}</div>
                    <div className="text-[11px] font-mono text-[#1668FF]">ID: {r.empId}</div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      r.status === "COMPLETED"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-[#FFF6F0] text-[#FF8552] border border-orange-100"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-slate-400">Progress</span>
                    <span className="font-bold text-[#1668FF]">{r.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[#1668FF] h-full rounded-full"
                      style={{ width: `${r.progress}%` }}
                    />
                  </div>
                </div>

                {r.certificateId && (
                  <div className="text-[11px] font-mono text-emerald-700 flex items-center gap-1 pt-1">
                    <Award className="w-3.5 h-3.5" /> Cert: {r.certificateId}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Reports Table */}
          <div className="hidden md:block bg-white border border-blue-100 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-[#F4F8FF] text-slate-500 font-semibold uppercase text-[10px] border-b border-blue-100">
                  <tr>
                    <th className="p-4">Candidate</th>
                    <th className="p-4">ID</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Progress</th>
                    <th className="p-4">Certificate</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reports.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FAFF] transition-colors">
                      <td className="p-4 font-bold text-slate-900">{r.name}</td>
                      <td className="p-4 font-mono text-[#1668FF] font-semibold">{r.empId}</td>
                      <td className="p-4 text-slate-600">{r.email}</td>
                      <td className="p-4 font-mono font-bold text-[#1668FF]">{r.progress}%</td>
                      <td className="p-4 font-mono text-xs">
                        {r.certificateId ? (
                          <span className="text-emerald-700 inline-flex items-center gap-1 font-semibold">
                            <Award className="w-3.5 h-3.5" /> {r.certificateId}
                          </span>
                        ) : (
                          <span className="text-slate-400 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-[#FFF6F0] text-[#FF8552] border border-orange-100"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
