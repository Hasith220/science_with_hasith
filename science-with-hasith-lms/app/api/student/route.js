import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const indexNo = (searchParams.get("index") || "").trim();
    if (!indexNo) {
      return NextResponse.json({ error: "Index number is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: student, error: stuErr } = await supabase
      .from("students")
      .select("*, classes(*)")
      .eq("index_no", indexNo)
      .single();

    if (stuErr || !student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const [{ data: papers }, { data: allClassMarks }, { data: attendance }, { data: fees }, { data: awards }] =
      await Promise.all([
        supabase.from("papers").select("*").eq("class_id", student.class_id).order("created_at", { ascending: true }),
        supabase.from("paper_marks").select("paper_id, student_index, mark"),
        supabase.from("attendance").select("*").eq("student_index", indexNo).order("attended_date", { ascending: false }),
        supabase.from("fee_payments").select("*").eq("student_index", indexNo).order("month_key", { ascending: true }),
        supabase.from("award_photos").select("*").order("created_at", { ascending: false }).limit(6),
      ]);

    const paperStats = (papers || []).map((p) => {
      const marksForPaper = (allClassMarks || []).filter((m) => m.paper_id === p.id);
      const stuMarkObj = marksForPaper.find((m) => m.student_index === indexNo);
      const avg = marksForPaper.length
        ? Math.round(marksForPaper.reduce((acc, m) => acc + m.mark, 0) / marksForPaper.length)
        : 0;
      const sorted = marksForPaper.map((m) => m.mark).sort((a, b) => b - a);
      const rank = stuMarkObj ? sorted.indexOf(stuMarkObj.mark) + 1 : null;
      return {
        id: p.id,
        title: p.title,
        mark: stuMarkObj ? stuMarkObj.mark : null,
        classAvg: avg,
        rank,
      };
    });

    return NextResponse.json({
      student,
      classInfo: student.classes,
      paperStats,
      attendance: attendance || [],
      fees: fees || [],
      awards: awards || [],
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
