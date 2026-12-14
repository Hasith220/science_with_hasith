import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

function isAuthorized(req) {
  const pass = req.headers.get("x-admin-password") || "";
  return pass && pass === process.env.ADMIN_PASSWORD;
}

export async function GET(req) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const [{ data: classes }, { data: students }, { data: papers }, { data: marks }, { data: attendance }, { data: fees }, { data: smsLogs }] =
      await Promise.all([
        supabase.from("classes").select("*").order("grade", { ascending: true }),
        supabase.from("students").select("*").order("index_no", { ascending: true }),
        supabase.from("papers").select("*").order("created_at", { ascending: true }),
        supabase.from("paper_marks").select("*"),
        supabase.from("attendance").select("*").order("scanned_at", { ascending: false }).limit(200),
        supabase.from("fee_payments").select("*"),
        supabase.from("sms_logs").select("*").order("sent_at", { ascending: false }).limit(50),
      ]);

    return NextResponse.json({
      classes: classes || [],
      students: students || [],
      papers: papers || [],
      marks: marks || [],
      attendance: attendance || [],
      fees: fees || [],
      smsLogs: smsLogs || [],
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { action, payload } = body;
    const supabase = getSupabaseAdmin();

    if (action === "add_class") {
      const { title, grade, academic_year, index_prefix, monthly_fee, schedule } = payload;
      const { data, error } = await supabase
        .from("classes")
        .insert({ title, grade, academic_year, index_prefix, monthly_fee, schedule })
        .select()
        .single();
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (action === "rename_class") {
      const { id, title, grade, monthly_fee, schedule } = payload;
      const { data, error } = await supabase
        .from("classes")
        .update({ title, grade, monthly_fee, schedule })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (action === "add_student") {
      const { name, class_id, parent_phone } = payload;
      const { data: nextIdx, error: rpcErr } = await supabase.rpc("generate_next_index", { p_class_id: class_id });
      if (rpcErr) throw rpcErr;
      const { data, error } = await supabase
        .from("students")
        .insert({ index_no: nextIdx, name, class_id, parent_phone })
        .select()
        .single();
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (action === "mark_attendance") {
      const { student_index, class_id, status } = payload;
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from("attendance")
        .upsert({ student_index, class_id, attended_date: today, status }, { onConflict: "student_index,attended_date" })
        .select()
        .single();
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (action === "add_paper") {
      const { class_id, title } = payload;
      const { data, error } = await supabase.from("papers").insert({ class_id, title }).select().single();
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (action === "save_mark") {
      const { paper_id, student_index, mark } = payload;
      const { data, error } = await supabase
        .from("paper_marks")
        .upsert({ paper_id, student_index, mark }, { onConflict: "paper_id,student_index" })
        .select()
        .single();
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (action === "toggle_fee") {
      const { student_index, month_key, amount, paid } = payload;
      if (paid) {
        const { error } = await supabase
          .from("fee_payments")
          .upsert({ student_index, month_key, amount }, { onConflict: "student_index,month_key" });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("fee_payments")
          .delete()
          .eq("student_index", student_index)
          .eq("month_key", month_key);
        if (error) throw error;
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "send_sms") {
      const { recipients } = payload; // [{ student_index, phone, message }]
      const smsUrl = process.env.SMS_API_URL;
      const smsToken = process.env.SMS_API_TOKEN;
      const senderId = process.env.SMS_SENDER_ID || "HasithSci";

      const logs = [];
      for (const r of recipients) {
        let status = "logged_only";
        if (smsUrl && smsToken) {
          try {
            const res = await fetch(smsUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${smsToken}`,
              },
              body: JSON.stringify({
                recipient: r.phone,
                sender_id: senderId,
                message: r.message,
              }),
            });
            status = res.ok ? "sent" : `failed_${res.status}`;
          } catch {
            status = "error";
          }
        }
        logs.push({ student_index: r.student_index, phone: r.phone, message: r.message, status });
      }

      if (logs.length) {
        await supabase.from("sms_logs").insert(logs);
      }
      return NextResponse.json({ sentCount: logs.length, logs });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
