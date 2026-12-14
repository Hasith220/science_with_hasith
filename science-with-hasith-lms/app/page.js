"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function HomePage() {
  const [indexNo, setIndexNo] = useState("");
  const router = useRouter();

  function handleStudentLogin(e) {
    e.preventDefault();
    const cleaned = indexNo.trim();
    if (!cleaned) return;
    router.push(`/portal/${encodeURIComponent(cleaned)}`);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950">
      <div className="max-w-md w-full bg-white rounded-3xl p-7 shadow-2xl space-y-6">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600 text-white font-bold text-xl flex items-center justify-center">
            S
          </div>
          <h1 className="text-xl font-bold text-slate-900 pt-2">Science With Hasith</h1>
          <p className="text-xs text-slate-500">Grade 6–11 Science Student Portal</p>
        </div>

        <form onSubmit={handleStudentLogin} className="space-y-3">
          <label className="block text-xs font-semibold text-slate-600 uppercase">
            Enter Your Index Number
          </label>
          <input
            type="text"
            required
            placeholder="e.g. 28734000"
            value={indexNo}
            onChange={(e) => setIndexNo(e.target.value)}
            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition"
          >
            View My Marks, Attendance &amp; Fees
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center">
          <Link href="/admin" className="text-xs font-semibold text-slate-500 hover:text-blue-600">
            Teacher Admin Login →
          </Link>
        </div>
      </div>
    </main>
  );
}
