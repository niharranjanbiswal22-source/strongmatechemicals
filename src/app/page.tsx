"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, User, UserPlus, Play, Award, CheckCircle2, ArrowRight, Eye, EyeOff, X } from "lucide-react";
import Footer from "@/components/Footer";

export default function HomePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"register" | "login">("register");

  // Candidate Login States
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  // Candidate Register States
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regEmpId, setRegEmpId] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [isRegPasswordFocused, setIsRegPasswordFocused] = useState(false);

  // Small Corner Admin Login Modal States
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [isAdminPassFocused, setIsAdminPassFocused] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCandidateLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Login failed. Check your credentials.");
      }

      if (data.user.mustChangePassword) {
        router.push("/force-password");
      } else if (data.user.role === "ADMIN" || data.user.role === "TRAINER") {
        router.push("/admin/dashboard");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          empId: regEmpId,
          department: "Candidate",
          password: regPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Registration failed.");
      }

      setSuccessMsg("Registration successful! Opening your training videos...");

      const loginRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: regEmail, password: regPassword }),
      });
      const loginData = await loginRes.json();
      if (loginData.user) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setActiveTab("login");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: adminUsername, password: adminPassword }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Invalid Admin credentials.");
      }

      if (data.user.role !== "ADMIN" && data.user.role !== "TRAINER") {
        throw new Error("Admin access required.");
      }

      setShowAdminModal(false);
      router.push("/admin/dashboard");
      router.refresh();
    } catch (err: any) {
      setAdminError(err.message);
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-white">
      {/* Minimal Header with Small Corner Admin Login */}
      <header className="border-b border-slate-800/80 bg-slate-900/70 backdrop-blur-md px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="relative h-8 sm:h-10 w-28 sm:w-40 bg-white px-2 py-0.5 rounded-lg shadow-sm border border-slate-700/50 flex items-center justify-center">
              <Image
                src="/images/strongmate-logo.png"
                alt="Strongmate Chemicals Logo"
                fill
                className="object-contain p-1"
                priority
              />
            </div>
            <div className="h-6 w-px bg-slate-700 hidden sm:block" />
            <div className="relative h-8 sm:h-10 w-24 sm:w-36 bg-white px-2 py-0.5 rounded-lg shadow-sm border border-slate-700/50 flex items-center justify-center">
              <Image
                src="/images/qlumate-logo.png"
                alt="Qlumate Brand Logo"
                fill
                className="object-contain p-1"
                priority
              />
            </div>
          </div>

          {/* Small Discreet Corner Admin Login */}
          <button
            type="button"
            onClick={() => {
              setAdminUsername("");
              setAdminPassword("");
              setAdminError(null);
              setIsAdminPassFocused(false);
              setShowAdminModal(true);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-400 hover:text-white transition flex items-center gap-1.5"
          >
            <Lock className="w-3 h-3 text-slate-500" />
            <span>Admin</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Side: Simple 3-Step Candidate Training Flow */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-red-950/80 border border-red-700/60 text-red-400 text-xs font-bold uppercase tracking-wider">
              Strongmate Chemicals Pvt. Ltd.
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Strongmate Chemicals <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400">
                New Joiner Training Portal
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg">
              Register your account, watch all 10 official training videos, and automatically receive your verified completion certificate.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-red-950/80 border border-red-800/60 text-red-400 flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">1. Candidate Registration</h3>
                <p className="text-xs text-slate-400">Create your candidate profile using your name and email address.</p>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-950/80 border border-amber-800/60 text-amber-400 flex items-center justify-center shrink-0">
                <Play className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">2. Watch 10 Training Videos</h3>
                <p className="text-xs text-slate-400">Complete all 10 sequential training video lessons at your pace.</p>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-950/80 border border-emerald-800/60 text-emerald-400 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">3. Download Certificate</h3>
                <p className="text-xs text-slate-400">Your official SCPL training certificate unlocks immediately after Video 10.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Candidate Register / Sign In Card */}
        <div id="login" className="lg:col-span-6 bg-slate-900/95 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="text-center space-y-1 mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {activeTab === "register" ? "Candidate Registration" : "Candidate Sign In"}
            </h2>
            <p className="text-xs text-slate-400">
              {activeTab === "register"
                ? "Create your account to start watching the 10 training videos"
                : "Sign in to continue your training videos or download your certificate"}
            </p>
          </div>

          {/* Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl mb-6 border border-slate-800">
            <button
              type="button"
              onClick={() => { setActiveTab("register"); setError(null); setSuccessMsg(null); }}
              className={`py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "register"
                  ? "bg-red-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <UserPlus className="w-4 h-4" /> Register
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab("login"); setError(null); setSuccessMsg(null); }}
              className={`py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "login"
                  ? "bg-red-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <User className="w-4 h-4" /> Sign In
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-950/80 border border-red-700/60 rounded-xl text-xs text-red-300 font-medium">
              ⚠️ {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-950/80 border border-emerald-700/60 rounded-xl text-xs text-emerald-300 font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {successMsg}
            </div>
          )}

          {activeTab === "register" ? (
            <form onSubmit={handleRegister} className="space-y-3.5 text-xs" autoComplete="off">
              <input type="text" name="fake_reg_user" className="hidden" tabIndex={-1} autoComplete="off" />
              <input type="password" name="fake_reg_pass" className="hidden" tabIndex={-1} autoComplete="off" />

              <div>
                <label className="block font-bold uppercase text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  name="reg_fullname"
                  autoComplete="off"
                  data-lpignore="true"
                  required
                  placeholder="Enter your full name"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-300 mb-1">Email Address *</label>
                <input
                  type="email"
                  name="reg_email_address"
                  autoComplete="off"
                  data-lpignore="true"
                  required
                  placeholder="Enter your email address"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-300 mb-1">Phone / Candidate ID (Optional)</label>
                <input
                  type="text"
                  name="reg_emp_code"
                  autoComplete="off"
                  data-lpignore="true"
                  placeholder="Optional phone or employee ID"
                  value={regEmpId}
                  onChange={(e) => setRegEmpId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-300 mb-1">Create Password *</label>
                <div className="relative">
                  <input
                    type={showRegPassword ? "text" : "password"}
                    name="reg_password_new"
                    readOnly={!isRegPasswordFocused}
                    onFocus={() => setIsRegPasswordFocused(true)}
                    onClick={() => setIsRegPasswordFocused(true)}
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck="false"
                    data-lpignore="true"
                    data-form-type="other"
                    required
                    placeholder="Minimum 6 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white rounded-xl text-sm font-bold shadow-xl shadow-red-950/50 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 mt-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>REGISTER & START TRAINING</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCandidateLogin} className="space-y-4" autoComplete="off">
              <input type="text" name="fake_user_remember" className="hidden" tabIndex={-1} autoComplete="off" />
              <input type="password" name="fake_pass_remember" className="hidden" tabIndex={-1} autoComplete="off" />

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Email Address / Candidate ID
                </label>
                <input
                  type="text"
                  name="portal_user_identity"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck="false"
                  data-lpignore="true"
                  data-form-type="other"
                  required
                  placeholder="Enter Email or ID"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="portal_user_security_key"
                    readOnly={!isPasswordFocused}
                    onFocus={() => setIsPasswordFocused(true)}
                    onClick={() => setIsPasswordFocused(true)}
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck="false"
                    data-lpignore="true"
                    data-form-type="other"
                    required
                    placeholder="Enter Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 transition pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white rounded-xl text-sm font-bold shadow-xl shadow-red-950/50 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>SIGN IN TO TRAINING</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Small Corner Admin Login Modal */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-red-500" /> Admin Login
              </h3>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {adminError && (
              <div className="p-2.5 bg-red-950/80 border border-red-700/60 rounded-xl text-xs text-red-300">
                ⚠️ {adminError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-3" autoComplete="off">
              <input type="text" name="fake_admin_user" className="hidden" tabIndex={-1} autoComplete="off" />
              <input type="password" name="fake_admin_pass" className="hidden" tabIndex={-1} autoComplete="off" />

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Admin Email / ID
                </label>
                <input
                  type="text"
                  name="admin_portal_id"
                  autoComplete="off"
                  data-lpignore="true"
                  required
                  placeholder="Enter admin email or ID"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showAdminPassword ? "text" : "password"}
                    name="admin_portal_key"
                    readOnly={!isAdminPassFocused}
                    onFocus={() => setIsAdminPassFocused(true)}
                    onClick={() => setIsAdminPassFocused(true)}
                    autoComplete="new-password"
                    data-lpignore="true"
                    required
                    placeholder="Enter admin password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    tabIndex={-1}
                    aria-label="Toggle admin password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showAdminPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={adminLoading}
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {adminLoading ? "Signing In..." : "LOGIN AS ADMIN"}
              </button>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
