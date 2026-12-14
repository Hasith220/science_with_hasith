"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Chart from "chart.js/auto";

export default function StudentPortalPage() {
  const { index } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const marksCanvasRef = useRef(null);
  const feesCanvasRef = useRef(null);

  useEffect(() => {
    fetch(`/api/student?index=${encodeURIComponent(index)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) setErr(d.error || "Student not found");
        else setData(d);
      })
      .catch(() => setErr("Failed to load student data"));
  }, [index]);

  useEffect(() => {
    if (!data || !marksCanvasRef.current || !feesCanvasRef.current) return;
    const mChart = new Chart(marksCanvasRef.current, {
      type: "line",
      data: {
        labels: data.paperStats.map((p) => p.title),
        datasets: [
          {
            label: "Your Marks (%)",
            data: data.paperStats.map((p) => p.mark ?? 0),
            borderColor: "#2563eb",
            backgroundColor: "rgba(37,99,235,0.12)",
            fill: true,
            tension: 0.35,
          },
          {
            label: "Class Average (%)",
            data: data.paperStats.map((p) => p.classAvg),
            borderColor: "#94a3b8",
            borderDash: [5, 5],
            tension: 0.35,
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } },
    });

    const paidMonths = new Set(data.fees.map((f) => f.month_key));
    const months = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
    const fChart = new Chart(feesCanvasRef.current, {
      type: "bar",
      data: {
        labels: months,
        datasets: [
          {
            label: "Monthly Fee",
            data: months.map(() => data.classInfo?.monthly_fee || 1500),
            backgroundColor: months.map((m) => (paidMonths.has(m) ? "#10b981" : "#f43f5e")),
            borderRadius: 6,
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    });

    return () => {
      mChart.destroy();
      fChart.destroy();
    };
  }, [data]);

  if (err) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="text-rose-600 font-semibold">{err}</p>
        <Link href="/" className="text-sm text-blue-600 underline">Back to Login</Link>
      </div>
    );
  }
  if (!data) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading your portal...</div>;
  }

  const { student, classInfo, paperStats, attendance, fees, awards } = data;
  const totalAtt = attendance.length || 1;
  const presentAtt = attendance.filter((a) => a.status !== "Absent").length;
  const attPct = Math.round((presentAtt / totalAtt) * 100);
  const latestPaper = paperStats[paperStats.length - 1];
  const curMonth = new Date().toISOString().slice(0, 7);
  const curPaid = fees.some((f) => f.month_key === curMonth);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <header className="bg-slate-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-blue-300 font-semibold uppercase">Science With Hasith</p>
          <h1 className="text-xl font-bold mt-0.5">{student.name}</h1>
          <p className="text-xs text-slate-300 font-mono">{student.index_no} • {classInfo?.title}</p>
        </div>
        <Link href="/" className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium">
          Switch Student
        </Link>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Attendance</p>
          <p className="text-3xl font-bold mt-1">{attPct}%</p>
          <p className="text-xs text-slate-500 mt-1">{presentAtt} of {attendance.length} classes</p>
        </div>
        <div className="bg-white rounded-2xl border p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Latest Paper</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">{latestPaper?.mark ?? "—"}%</p>
          <p className="text-xs text-slate-500 mt-1">{latestPaper?.rank ? `Rank #${latestPaper.rank}` : "No papers yet"}</p>
        </div>
        <div className="bg-white rounded-2xl border p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">This Month Fee</p>
          <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold ${curPaid ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
            {curPaid ? "Paid" : "Pending"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border p-5 space-y-2">
          <h2 className="text-base font-bold">Paper Marks Graph</h2>
          <div className="relative h-72"><canvas ref={marksCanvasRef} /></div>
        </div>
        <div className="lg:col-span-5 bg-white rounded-2xl border p-5 space-y-2">
          <h2 className="text-base font-bold">Fees Graph</h2>
          <div className="relative h-72"><canvas ref={feesCanvasRef} /></div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border p-5 space-y-3">
        <h2 className="text-base font-bold">Prize Winners &amp; Class Awards</h2>
        {awards.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {awards.map((aw) => (
              <div key={aw.id} className="rounded-xl overflow-hidden border bg-slate-50">
                <img src={aw.image_url} alt={aw.title} className="w-full h-44 object-cover" />
                <div className="p-3">
                  <p className="text-sm font-bold">{aw.title}</p>
                  {aw.caption && <p className="text-xs text-slate-500">{aw.caption}</p>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">Award photos uploaded to Supabase Storage will appear here.</p>
        )}
      </div>
    </div>
  );
}
