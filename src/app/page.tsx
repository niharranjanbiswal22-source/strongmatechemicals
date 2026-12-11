"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Lock,
  User,
  UserPlus,
  Play,
  Award,
  CheckCircle2,
  ArrowRight,
  Eye,
  EyeOff,
  X,
  Video,
  Clock,
  FileCheck2,
  Sparkles,
  PlayCircle,
  ShieldCheck,
  Mail,
  KeyRound,
  ArrowLeft,
} from "lucide-react";
import Footer from "@/components/Footer";
import { sendOtpWithEmailJS } from "@/lib/emailjs";

export default function HomePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"register" | "login" | "forgot">("register");

  // Candidate Login States
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  // Candidate Register + Email OTP States
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regEmpId, setRegEmpId] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [isRegPasswordFocused, setIsRegPasswordFocused] = useState(false);
  const [regStep, setRegStep] = useState<"form" | "otp">("form");
  const [regOtp, setRegOtp] = useState("");

  // Forgot Password + Email OTP States
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStep, setForgotStep] = useState<"email" | "verify">("email");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [showForgotPass, setShowForgotPass] = useState(false);
  const [isForgotPassFocused, setIsForgotPassFocused] = useState(false);

  // Cooldown for Resend OTP
  const [otpCooldown, setOtpCooldown] = useState(0);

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

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const focusAuthCard = (tab: "register" | "login" | "forgot") => {
    setActiveTab(tab);
    setError(null);
    setSuccessMsg(null);
    const el = document.getElementById("login");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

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

  const requestAndSendOtp = async (
    email: string,
    name: string,
    purpose: "REGISTER" | "RESET_PASSWORD"
  ) => {
    const res = await fetch("/api/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name, purpose }),
    });

    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || "Failed to generate OTP.");
    }

    await sendOtpWithEmailJS({
      toEmail: data.email,
      toName: data.recipientName,
      otpCode: data.otp,
      purpose,
    });

    setOtpCooldown(30);
  };

  const handleSendRegisterOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (regPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    try {
      await requestAndSendOtp(regEmail, regName, "REGISTER");
      setRegOtp("");
      setRegStep("otp");
      setSuccessMsg(`6-digit OTP sent to ${regEmail}. Please check your inbox.`);
    } catch (err: any) {
      setError(err.message || "Could not send verification OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRegisterOtp = async (e: React.FormEvent) => {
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
          otp: regOtp,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "OTP verification failed.");
      }

      setSuccessMsg("Email verified! Opening your 10 training videos...");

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
        setRegStep("form");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      await requestAndSendOtp(forgotEmail, "", "RESET_PASSWORD");
      setForgotOtp("");
      setForgotStep("verify");
      setSuccessMsg(`Password reset OTP sent to ${forgotEmail}.`);
    } catch (err: any) {
      setError(err.message || "Could not send password reset OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (forgotNewPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    if (forgotNewPassword !== forgotConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail,
          otp: forgotOtp,
          newPassword: forgotNewPassword,
          confirmPassword: forgotConfirmPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to reset password.");
      }

      setUsername(forgotEmail);
      setPassword("");
      setForgotOtp("");
      setForgotNewPassword("");
      setForgotConfirmPassword("");
      setForgotStep("email");
      setActiveTab("login");
      setSuccessMsg("Password updated successfully! Sign in with your new password.");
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
    <div id="featured" className="min-h-screen flex flex-col bg-white text-slate-900 overflow-x-hidden">
      {/* Top Navbar (Clean Light Sky Header matching reference UI) */}
      <header className="sticky top-0 z-40 bg-[#F5F9FF]/90 backdrop-blur-md border-b border-blue-100/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand Logos */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div className="relative h-9 sm:h-10 w-28 sm:w-36 bg-white px-2 py-1 rounded-xl shadow-sm border border-blue-100 flex items-center justify-center">
              <Image
                src="/images/strongmate-logo.png"
                alt="Strongmate Chemicals Logo"
                fill
                className="object-contain p-1"
                priority
              />
            </div>
            <div className="h-6 w-px bg-blue-200 hidden sm:block" />
            <div className="relative h-9 sm:h-10 w-24 sm:w-32 bg-white px-2 py-1 rounded-xl shadow-sm border border-blue-100 hidden xs:flex sm:flex items-center justify-center">
              <Image
                src="/images/qlumate-logo.png"
                alt="Qlumate Brand Logo"
                fill
                className="object-contain p-1"
                priority
              />
            </div>
          </div>

          {/* Center Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-500">
            <a href="#featured" className="text-slate-900 font-semibold">
              Featured
            </a>
            <a href="#steps" className="hover:text-[#1668FF] transition">
              Training Steps
            </a>
            <a href="#curriculum" className="hover:text-[#1668FF] transition">
              10 Videos
            </a>
            <a href="#overview" className="hover:text-[#1668FF] transition">
              Certificate
            </a>
          </nav>

          {/* Right Actions: Login + Royal Blue Register + Small Corner Admin */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => focusAuthCard("login")}
              className="text-xs font-semibold text-slate-600 hover:text-[#1668FF] px-2.5 py-2 transition hidden sm:inline-block"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => focusAuthCard("register")}
              className="px-4 sm:px-5 py-2.5 bg-[#1668FF] hover:bg-[#0D56DF] text-white text-xs font-semibold rounded-lg shadow-md shadow-blue-500/25 transition"
            >
              Register
            </button>
            {/* Small Corner Admin Login */}
            <button
              type="button"
              title="Admin Login"
              onClick={() => {
                setAdminUsername("");
                setAdminPassword("");
                setAdminError(null);
                setIsAdminPassFocused(false);
                setShowAdminModal(true);
              }}
              className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white/90 hover:bg-slate-50 text-[10px] font-medium text-slate-400 hover:text-slate-700 transition flex items-center gap-1"
            >
              <Lock className="w-3 h-3" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION (Exact Light Sky-Blue + Organic Blue Blob + Overlapping White Bar) */}
      <section className="relative bg-gradient-to-br from-[#F3F8FF] via-[#F7FAFF] to-[#EAF2FF] pt-10 pb-20 sm:pt-14 sm:pb-24 border-b border-blue-100/50">
        {/* Subtle decorative dot pattern */}
        <div className="absolute right-10 top-12 w-48 h-48 bg-dot-pattern opacity-60 pointer-events-none hidden lg:block" />
        <div className="absolute left-6 bottom-10 w-36 h-24 bg-dot-pattern opacity-50 pointer-events-none hidden lg:block" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center relative z-10">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100/70 text-[#1668FF] text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Strongmate Chemicals Pvt. Ltd.
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold text-[#111827] leading-[1.13] tracking-tight">
              Strongmate Chemicals <br />
              <span className="text-[#1668FF]">New Joiner</span> <br />
              Training Portal.
            </h1>

            <p className="text-sm sm:text-base text-slate-500 leading-relaxed max-w-md">
              Register your candidate account, complete all 10 official training videos step-by-step, and unlock your verified completion certificate.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => focusAuthCard("register")}
                className="px-7 py-3.5 bg-[#1668FF] hover:bg-[#0D56DF] text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition flex items-center gap-2"
              >
                <span>Start Training</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => focusAuthCard("login")}
                className="px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-semibold rounded-xl transition shadow-sm"
              >
                Already Registered?
              </button>
            </div>
          </div>

          {/* Right Hero Column: Organic Blue Blob + Floating 3D Badges + Clean White Candidate Auth Card */}
          <div className="lg:col-span-6 relative flex items-center justify-center">
            {/* Organic Curved Royal Blue Backdrop Shape */}
            <div
              className="absolute -inset-4 sm:inset-0 bg-gradient-to-br from-[#5CA6FF] via-[#2B7BFF] to-[#1158D6] rounded-[42%_58%_60%_40%/46%_45%_55%_54%] opacity-90 blur-[0px] shadow-2xl shadow-blue-500/25 pointer-events-none"
              aria-hidden="true"
            />

            {/* Floating 3D Icon Badge Top-Left */}
            <div className="hidden sm:flex absolute -left-4 top-10 z-20 w-12 h-12 rounded-2xl bg-white shadow-xl shadow-blue-900/15 items-center justify-center text-[#1668FF] -rotate-12 border border-blue-50">
              <Video className="w-6 h-6" />
            </div>

            {/* Floating 3D Icon Badge Bottom-Left (Warm Peach/Coral Accent matching reference!) */}
            <div className="hidden sm:flex absolute -left-3 bottom-12 z-20 w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FFB085] to-[#FF8552] shadow-xl shadow-orange-500/25 items-center justify-center text-white rotate-12">
              <Award className="w-6 h-6" />
            </div>

            {/* Candidate Registration / Sign In Card */}
            <div
              id="login"
              className="relative z-10 w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl shadow-blue-950/15 border border-blue-50"
            >
              <div className="text-center space-y-1 mb-5">
                <h2 className="text-xl font-bold text-[#111827]">
                  {activeTab === "register"
                    ? regStep === "otp"
                      ? "Verify Your Email"
                      : "Candidate Registration"
                    : activeTab === "forgot"
                    ? "Reset Password"
                    : "Candidate Sign In"}
                </h2>
                <p className="text-xs text-slate-500">
                  {activeTab === "register"
                    ? regStep === "otp"
                      ? "Enter the 6-digit OTP sent to your email"
                      : "Create your account with Email OTP verification"
                    : activeTab === "forgot"
                    ? forgotStep === "email"
                      ? "Enter your registered email to receive an OTP"
                      : "Enter OTP and set your new password"
                    : "Sign in to continue watching or download certificate"}
                </p>
              </div>

              {/* Clean Pill Tabs */}
              {activeTab !== "forgot" ? (
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F2F6FF] rounded-xl mb-5 border border-blue-100/70">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("register");
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className={`py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      activeTab === "register"
                        ? "bg-[#1668FF] text-white shadow-sm shadow-blue-500/20"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Register
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("login");
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className={`py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      activeTab === "login"
                        ? "bg-[#1668FF] text-white shadow-sm shadow-blue-500/20"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <User className="w-3.5 h-3.5" /> Sign In
                  </button>
                </div>
              ) : (
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("login");
                      setForgotStep("email");
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1668FF] transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                  </button>
                </div>
              )}

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium">
                  ⚠️ {error}
                </div>
              )}

              {successMsg && (
                <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> {successMsg}
                </div>
              )}

              {activeTab === "register" ? (
                regStep === "form" ? (
                  <form onSubmit={handleSendRegisterOtp} className="space-y-3.5 text-xs" autoComplete="off">
                    <input type="text" name="fake_reg_user" className="hidden" tabIndex={-1} autoComplete="off" />
                    <input type="password" name="fake_reg_pass" className="hidden" tabIndex={-1} autoComplete="off" />

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                      <input
                        type="text"
                        name="reg_fullname"
                        autoComplete="off"
                        data-lpignore="true"
                        required
                        placeholder="Enter your full name"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] focus:bg-white transition"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                      <input
                        type="email"
                        name="reg_email_address"
                        autoComplete="off"
                        data-lpignore="true"
                        required
                        placeholder="Enter your email address"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] focus:bg-white transition"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Phone / Candidate ID (Optional)</label>
                      <input
                        type="text"
                        name="reg_emp_code"
                        autoComplete="off"
                        data-lpignore="true"
                        placeholder="Optional phone or employee ID"
                        value={regEmpId}
                        onChange={(e) => setRegEmpId(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] focus:bg-white transition"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Create Password *</label>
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
                          className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] focus:bg-white transition pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(!showRegPassword)}
                          tabIndex={-1}
                          aria-label="Toggle password visibility"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Mail className="w-4 h-4" />
                          <span>Send Email OTP</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyRegisterOtp} className="space-y-4 text-xs" autoComplete="off">
                    <div className="p-3 bg-[#F4F8FF] border border-blue-100 rounded-xl text-slate-600">
                      OTP sent to <strong className="text-[#111827]">{regEmail}</strong>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">6-Digit Email OTP *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        placeholder="Enter 6-digit OTP"
                        value={regOtp}
                        onChange={(e) => setRegOtp(e.target.value.replace(/\D/g, ""))}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 text-center tracking-[0.4em] font-mono text-base font-bold text-slate-900 placeholder-slate-400 placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:font-normal focus:outline-none focus:border-[#1668FF] focus:bg-white transition"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading || regOtp.length !== 6}
                      className="w-full py-3 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>Verify OTP & Start Training</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRegStep("form");
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="text-slate-500 hover:text-slate-800 font-medium"
                      >
                        ← Change Email
                      </button>

                      <button
                        type="button"
                        disabled={otpCooldown > 0 || loading}
                        onClick={handleSendRegisterOtp}
                        className="text-[#1668FF] hover:underline font-semibold disabled:opacity-50 disabled:no-underline"
                      >
                        {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : "Resend OTP"}
                      </button>
                    </div>
                  </form>
                )
              ) : activeTab === "forgot" ? (
                forgotStep === "email" ? (
                  <form onSubmit={handleSendResetOtp} className="space-y-4 text-xs" autoComplete="off">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Registered Email Address *</label>
                      <input
                        type="email"
                        required
                        autoComplete="off"
                        data-lpignore="true"
                        placeholder="Enter your registered email"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] focus:bg-white transition"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Mail className="w-4 h-4" />
                          <span>Send Reset OTP</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-3.5 text-xs" autoComplete="off">
                    <div className="p-2.5 bg-[#F4F8FF] border border-blue-100 rounded-xl text-slate-600">
                      Reset OTP sent to <strong className="text-[#111827]">{forgotEmail}</strong>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">6-Digit OTP *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        placeholder="Enter 6-digit OTP"
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ""))}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-center tracking-[0.4em] font-mono text-sm font-bold text-slate-900 placeholder-slate-400 placeholder:tracking-normal placeholder:font-sans placeholder:font-normal focus:outline-none focus:border-[#1668FF] focus:bg-white transition"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">New Password *</label>
                      <div className="relative">
                        <input
                          type={showForgotPass ? "text" : "password"}
                          readOnly={!isForgotPassFocused}
                          onFocus={() => setIsForgotPassFocused(true)}
                          onClick={() => setIsForgotPassFocused(true)}
                          autoComplete="new-password"
                          data-lpignore="true"
                          required
                          placeholder="Minimum 6 characters"
                          value={forgotNewPassword}
                          onChange={(e) => setForgotNewPassword(e.target.value)}
                          className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] focus:bg-white transition pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowForgotPass(!showForgotPass)}
                          tabIndex={-1}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showForgotPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Confirm New Password *</label>
                      <input
                        type={showForgotPass ? "text" : "password"}
                        autoComplete="new-password"
                        data-lpignore="true"
                        required
                        placeholder="Re-enter new password"
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] focus:bg-white transition"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading || forgotOtp.length !== 6}
                      className="w-full py-3 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <KeyRound className="w-4 h-4" />
                          <span>Verify OTP & Reset Password</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setForgotStep("email");
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="text-slate-500 hover:text-slate-800 font-medium"
                      >
                        ← Change Email
                      </button>

                      <button
                        type="button"
                        disabled={otpCooldown > 0 || loading}
                        onClick={handleSendResetOtp}
                        className="text-[#1668FF] hover:underline font-semibold disabled:opacity-50 disabled:no-underline"
                      >
                        {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : "Resend OTP"}
                      </button>
                    </div>
                  </form>
                )
              ) : (
                <form onSubmit={handleCandidateLogin} className="space-y-4 text-xs" autoComplete="off">
                  <input type="text" name="fake_user_remember" className="hidden" tabIndex={-1} autoComplete="off" />
                  <input type="password" name="fake_pass_remember" className="hidden" tabIndex={-1} autoComplete="off" />

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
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
                      placeholder="Enter your email or ID"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-semibold text-slate-700">Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("forgot");
                          setForgotStep("email");
                          setForgotEmail(username.includes("@") ? username : "");
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="text-[11px] font-semibold text-[#1668FF] hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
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
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] focus:bg-white transition pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1}
                        aria-label="Toggle password visibility"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Sign In to Training</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FLOATING OVERLAPPING WHITE INFO BAR (Matching bottom hero card in reference) */}
      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 -mt-10 relative z-20">
        <div className="bg-white rounded-2xl shadow-xl shadow-blue-900/5 border border-slate-100 p-5 sm:px-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0">
              <PlayCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111827]">10 Training Videos</div>
              <div className="text-xs text-slate-400">Step-by-step video lessons</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 sm:border-l sm:border-slate-100 sm:pl-6">
            <div className="w-10 h-10 rounded-full bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111827]">100% Online</div>
              <div className="text-xs text-slate-400">Watch anytime, self-paced</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 sm:border-l sm:border-slate-100 sm:pl-6">
            <div className="w-10 h-10 rounded-full bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111827]">Instant Certificate</div>
              <div className="text-xs text-slate-400">Generated after Video 10</div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: 4-CARD FEATURE GRID (Matching "Health Services For You") */}
      <section id="steps" className="py-20 bg-white relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
              Training Process For You
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Simple 4-step journey from candidate registration to receiving your verified certificate
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white border border-slate-100 hover:border-blue-100 rounded-2xl p-6 text-center space-y-4 shadow-sm hover:shadow-xl hover:shadow-blue-900/5 transition-all">
              <div className="w-16 h-16 rounded-2xl bg-[#F4F8FF] mx-auto flex items-center justify-center text-[#1668FF]">
                <UserPlus className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-[#111827]">1. Quick Registration</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Register with your name and email address to create your training profile immediately.
              </p>
            </div>

            <div className="bg-white border border-slate-100 hover:border-blue-100 rounded-2xl p-6 text-center space-y-4 shadow-sm hover:shadow-xl hover:shadow-blue-900/5 transition-all">
              <div className="w-16 h-16 rounded-2xl bg-[#FFF6F0] mx-auto flex items-center justify-center text-[#FF8552]">
                <Play className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-[#111827]">2. Watch 10 Videos</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Access all 10 official Strongmate & Qlumate training video lessons in sequential order.
              </p>
            </div>

            <div className="bg-white border border-slate-100 hover:border-blue-100 rounded-2xl p-6 text-center space-y-4 shadow-sm hover:shadow-xl hover:shadow-blue-900/5 transition-all">
              <div className="w-16 h-16 rounded-2xl bg-[#F4F8FF] mx-auto flex items-center justify-center text-[#1668FF]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-[#111827]">3. Auto Progress</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every video completion is automatically recorded on your candidate training dashboard.
              </p>
            </div>

            <div className="bg-white border border-slate-100 hover:border-blue-100 rounded-2xl p-6 text-center space-y-4 shadow-sm hover:shadow-xl hover:shadow-blue-900/5 transition-all">
              <div className="w-16 h-16 rounded-2xl bg-[#FFF6F0] mx-auto flex items-center justify-center text-[#FF8552]">
                <FileCheck2 className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-[#111827]">4. Get Certificate</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Unlock and download your official QR-verified PDF certificate after finishing Video 10.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: SPLIT CHECKLIST + FLOATING CARD (Matching "Recognize The Symptoms" section) */}
      <section id="curriculum" className="py-16 bg-[#FAFBFD] border-y border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="text-[11px] font-bold text-[#FF8552] uppercase tracking-wider">
              Training Program
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] leading-snug">
              Complete All 10 Official <br /> Training Video Lessons
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs text-slate-600">
              {[
                "Company Orientation & Vision",
                "Manufacturing & Quality Standards",
                "Waterproofing Science Basics",
                "Surface Preparation SOPs",
                "Qlumate Black Guard & White Guard",
                "SBR, QLW-100 & Epoxy Grout",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#EEF4FF] text-[#1668FF] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-medium">{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => focusAuthCard("register")}
                className="px-5 py-2.5 bg-white hover:bg-[#1668FF] text-slate-700 hover:text-white border border-slate-200 hover:border-[#1668FF] rounded-lg text-xs font-semibold transition inline-flex items-center gap-2 shadow-sm"
              >
                <span>Register & Start</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right Preview Card matching reference right illustration card */}
          <div className="lg:col-span-6 relative">
            <div className="bg-gradient-to-br from-[#EAF2FF] to-[#D9E8FF] rounded-3xl p-8 sm:p-10 relative overflow-hidden">
              <div className="bg-white rounded-2xl p-6 shadow-xl shadow-blue-900/10 space-y-4 relative z-10 border border-blue-50">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#1668FF] bg-[#EEF4FF] px-3 py-1 rounded-full">
                    10-Video Program
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-600">100% Tracked</span>
                </div>
                <h3 className="text-base font-bold text-[#111827]">
                  Strongmate Chemicals & Qlumate Certification
                </h3>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div className="bg-gradient-to-r from-[#2B7BFF] to-[#1668FF] h-full w-4/5 rounded-full" />
                </div>
                <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                  <span>10 Lessons Included</span>
                  <span className="text-[#1668FF] font-semibold">Auto Certificate →</span>
                </div>
              </div>

              {/* Small floating pill matching "Contact Doctors" */}
              <div className="mt-4 inline-flex items-center gap-2.5 bg-white px-4 py-2.5 rounded-xl shadow-md border border-blue-50 text-xs">
                <span className="w-7 h-7 rounded-full bg-[#1668FF] text-white flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <div className="font-bold text-[#111827]">Verified Credential</div>
                  <div className="text-[10px] text-slate-400">Issued upon completing Video 10</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: PROGRAM OVERVIEW + 4 STATS (Matching "Waraso Services / Central Hospital") */}
      <section id="overview" className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="bg-gradient-to-br from-[#3C8BFF] to-[#1158D6] rounded-3xl p-8 text-white shadow-2xl shadow-blue-500/20 space-y-5 relative overflow-hidden">
              <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
                <Award className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-extrabold leading-snug">
                Official Training Completion Certificate
              </h3>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                Every candidate who completes all 10 training videos receives a unique verifiable SCPL certificate ready for instant PDF download.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => focusAuthCard("register")}
                  className="px-5 py-2.5 bg-white text-[#1668FF] rounded-xl text-xs font-bold shadow hover:bg-blue-50 transition"
                >
                  Create Candidate Account
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
                Strongmate Training Portal
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-lg">
                Designed to keep onboarding fast and clear: register once, watch your 10 assigned training videos, and collect your official certificate.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              <div className="bg-white border border-slate-100 rounded-2xl p-4 text-center shadow-sm">
                <div className="text-2xl font-extrabold text-[#111827]">10</div>
                <div className="text-[11px] text-slate-400 mt-1">Training Videos</div>
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl p-4 text-center shadow-sm">
                <div className="text-2xl font-extrabold text-[#1668FF]">100%</div>
                <div className="text-[11px] text-slate-400 mt-1">Online Access</div>
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl p-4 text-center shadow-sm">
                <div className="text-2xl font-extrabold text-[#111827]">1</div>
                <div className="text-[11px] text-slate-400 mt-1">Simple Track</div>
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl p-4 text-center shadow-sm">
                <div className="text-2xl font-extrabold text-[#1668FF]">PDF</div>
                <div className="text-[11px] text-slate-400 mt-1">Auto Certificate</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Small Corner Admin Login Modal */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#1668FF]" /> Admin Login
              </h3>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {adminError && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
                ⚠️ {adminError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-3" autoComplete="off">
              <input type="text" name="fake_admin_user" className="hidden" tabIndex={-1} autoComplete="off" />
              <input type="password" name="fake_admin_pass" className="hidden" tabIndex={-1} autoComplete="off" />

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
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
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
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
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1668FF] pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    tabIndex={-1}
                    aria-label="Toggle admin password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showAdminPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={adminLoading}
                className="w-full py-2.5 bg-[#1668FF] hover:bg-[#0D56DF] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 disabled:opacity-50"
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
