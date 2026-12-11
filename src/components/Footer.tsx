import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Award, MapPin, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-[#F3F8FF] border-t border-blue-100 text-slate-600 py-12 px-4 sm:px-6 lg:px-8 mt-auto">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        {/* Brand Summary */}
        <div className="space-y-4 md:col-span-2">
          <div className="flex items-center gap-3">
            <div className="relative h-9 w-36 bg-white px-2.5 py-1 rounded-xl shadow-sm border border-blue-100">
              <Image
                src="/images/strongmate-logo.png"
                alt="Strongmate Chemicals"
                fill
                className="object-contain p-1"
              />
            </div>
            <div className="relative h-9 w-32 bg-white px-2.5 py-1 rounded-xl shadow-sm border border-blue-100">
              <Image
                src="/images/qlumate-logo.png"
                alt="Qlumate"
                fill
                className="object-contain p-1"
              />
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-500 max-w-sm">
            We are committed to equipping every Strongmate Chemicals & Qlumate candidate with complete product and application training.
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#1668FF]">
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4" /> ISO Certified Organization
            </span>
            <span className="flex items-center gap-1.5 text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#1668FF]" /> Verified Certificates
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="space-y-2.5 text-xs">
          <h4 className="text-slate-900 font-bold mb-3">Portal Menu</h4>
          <ul className="space-y-2 text-slate-500">
            <li>
              <a href="#featured" className="hover:text-[#1668FF] transition">
                Home
              </a>
            </li>
            <li>
              <a href="#steps" className="hover:text-[#1668FF] transition">
                Training Flow
              </a>
            </li>
            <li>
              <a href="#curriculum" className="hover:text-[#1668FF] transition">
                10 Training Videos
              </a>
            </li>
            <li>
              <a href="#login" className="hover:text-[#1668FF] transition">
                Candidate Register
              </a>
            </li>
          </ul>
        </div>

        {/* Corporate Locations */}
        <div className="space-y-2 text-xs">
          <h4 className="text-slate-900 font-bold mb-3 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#1668FF]" /> Corporate HQ
          </h4>
          <p className="text-slate-700 font-semibold">Strongmate Chemicals Pvt. Ltd.</p>
          <p className="text-slate-500">Bhubaneswar, Odisha, India</p>
          <p className="text-slate-500 pt-1">info@strongmatechemicals.com</p>
          <div className="pt-2">
            <Link href="/verify-certificate" className="text-[#1668FF] hover:underline font-medium">
              Verify Certificate
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto border-t border-blue-100/80 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
        <div>
          © {new Date().getFullYear()} Strongmate Chemicals Pvt. Ltd. All Rights Reserved.
        </div>
        <div>
          Developed by{" "}
          <a
            href="https://niharbiswal.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1668FF] hover:underline font-semibold transition"
          >
            Nihar Ranjan Biswal
          </a>
        </div>
      </div>
    </footer>
  );
}
