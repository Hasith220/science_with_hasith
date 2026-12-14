"use client";
import { useState } from "react";
import QRCode from "qrcode";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState("attendance");
  const [msg, setMsg] = useState("");

  // Forms
  const [scanIndex, setScanIndex] = useState("");
  const [newStuName, setNewStuName] = useState("");
  const [newStuPhone, setNewStuPhone] = useState("");
  const [newStuClass, setNewStuClass] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [smsText, setSmsText] = useState("Science With Hasith: {NAME} ({INDEX}) scored {MARK}% in the latest paper.");
  const [smsClass, setSmsClass] = useState("");

  async function loadAll(passOverride) {
    const res = await fetch("/api/admin", { headers: { "x-admin-password": passOverride || password } });
    if (!res.ok) {
      setMsg("Invalid Admin Password");
      return false;
    }
    const data = await res.json();
    setDb(data);
    if (!newStuClass && data.classes[0]) setNewStuClass(data.classes[0].id);
    if (!smsClass && data.classes[0]) setSmsClass(data.classes[0].id);
    setAuthed(true);
    setMsg("");
    return true;
  }

  async function callApi(action, payload) {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-password": password },
      body: JSON.stringify({ action, payload }),
    });
    const out = await res.json();
    if (!res.ok) {
      setMsg(out.error || "Action failed");
      return null;
    }
    await loadAll();
    return out;
  }

  async function handleAddStudent(e) {
    e.preventDefault();
    const res = await callApi("add_student", { name: newStuName, class_id: newStuClass, parent_phone: newStuPhone });
    if (res?.data) {
      const url = await QRCode.toDataURL(res.data.index_no, { width: 260, margin: 2 });
      setQrDataUrl(url);
      setNewStuName("");
      setNewStuPhone("");
      setMsg(`Added ${res.data.name} (${res.data.index_no})`);
    }
  }

  async function handleScan(e) {
    e.preventDefault();
    const stu = db.students.find((s) => s.index_no === scanIndex.trim());
    if (!stu) return setMsg("Index number not found");
    await callApi("mark_attendance", { student_index: stu.index_no, class_id: stu.class_id, status: "Present" });
    setScanIndex("");
    setMsg(`Marked Present: ${stu.name} (${stu.index_no})`);
  }

  async function handleBulkSms() {
    const targets = db.students.filter((s) => s.class_id === smsClass);
    const recipients = targets.map((s) => ({
      student_index: s.index_no,
      phone: s.parent_phone,
      message: smsText.replaceAll("{NAME}", s.name).replaceAll("{INDEX}", s.index_no).replaceAll("{MARK}", "—"),
    }));
    const res = await callApi("send_sms", { recipients });
    if (res) setMsg(`Processed ${res.sentCount} SMS message(s)`);
  }

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-900">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadAll();
          }}
          className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl"
        >
          <h1 className="text-lg font-bold">Teacher Admin Login</h1>
          {msg && <p className="text-xs text-rose-600">{msg}</p>}
          <input
            type="password"
            required
            placeholder="Admin Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded-xl px-3 py-2 text-sm"
          />
          <button type="submit" className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold">
            Sign In
          </button>
        </form>
      </div>
    );
  }

  const curMonth = new Date().toISOString().slice(0, 7);
  const unpaid = db.students.filter((s) => !db.fees.some((f) => f.student_index === s.index_no && f.month_key === curMonth));

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white p-4 rounded-2xl">
        <h1 className="font-bold">Science With Hasith — Teacher Admin</h1>
        <div className="flex flex-wrap gap-2 text-xs">
          {["attendance", "students", "unpaid", "sms"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg capitalize ${tab === t ? "bg-blue-600" : "bg-slate-800"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </header>

      {msg && <div className="p-3 rounded-xl bg-blue-50 text-blue-800 text-xs font-semibold">{msg}</div>}

      {tab === "attendance" && (
        <div className="bg-white rounded-2xl border p-5 space-y-4">
          <h2 className="font-bold">Mark Attendance (Scan / Enter Index No)</h2>
          <form onSubmit={handleScan} className="flex gap-2 max-w-md">
            <input
              value={scanIndex}
              onChange={(e) => setScanIndex(e.target.value)}
              placeholder="Index No (e.g. 28734000)"
              className="flex-1 border rounded-xl px-3 py-2 text-sm font-mono"
            />
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold">
              Mark Present
            </button>
          </form>
        </div>
      )}

      {tab === "students" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={handleAddStudent} className="bg-white rounded-2xl border p-5 space-y-3">
            <h2 className="font-bold">Add Student (Auto Index No)</h2>
            <input value={newStuName} onChange={(e) => setNewStuName(e.target.value)} required placeholder="Student Name" className="w-full border rounded-xl px-3 py-2 text-sm" />
            <select value={newStuClass} onChange={(e) => setNewStuClass(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm">
              {db.classes.map((c) => <option key={c.id} value={c.id}>{c.title} ({c.index_prefix}XXX)</option>)}
            </select>
            <input value={newStuPhone} onChange={(e) => setNewStuPhone(e.target.value)} required placeholder="Parent Mobile" className="w-full border rounded-xl px-3 py-2 text-sm" />
            <button type="submit" className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold">Register &amp; Generate QR</button>
            {qrDataUrl && <img src={qrDataUrl} alt="Student QR" className="mx-auto w-40 h-40 border rounded-xl p-2" />}
          </form>

          <div className="bg-white rounded-2xl border p-5 space-y-2 max-h-96 overflow-y-auto">
            <h2 className="font-bold">Students ({db.students.length})</h2>
            {db.students.map((s) => (
              <div key={s.index_no} className="flex justify-between text-xs py-1.5 border-b">
                <span><strong>{s.index_no}</strong> — {s.name}</span>
                <span className="text-slate-500">{s.parent_phone}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "unpaid" && (
        <div className="bg-white rounded-2xl border p-5 space-y-3">
          <h2 className="font-bold">Unpaid Students ({curMonth}) — {unpaid.length}</h2>
          {unpaid.map((s) => (
            <div key={s.index_no} className="flex items-center justify-between text-sm py-2 border-b">
              <span><strong>{s.index_no}</strong> • {s.name} ({s.parent_phone})</span>
              <button
                onClick={() => callApi("toggle_fee", { student_index: s.index_no, month_key: curMonth, amount: 1500, paid: true })}
                className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
              >
                Mark Paid
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "sms" && (
        <div className="bg-white rounded-2xl border p-5 space-y-3 max-w-xl">
          <h2 className="font-bold">Send Optional SMS via Your SMS API</h2>
          <select value={smsClass} onChange={(e) => setSmsClass(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm">
            {db.classes.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <textarea value={smsText} onChange={(e) => setSmsText(e.target.value)} rows={3} className="w-full border rounded-xl px-3 py-2 text-sm" />
          <button onClick={handleBulkSms} className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold">
            Send SMS to Class
          </button>
        </div>
      )}
    </div>
  );
}
