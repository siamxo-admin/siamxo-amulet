import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "ปิดระบบสมัครและเข้าสู่ระบบด้วยรหัสผ่านแล้ว กรุณาเข้าสู่ระบบด้วย LINE หรือ Google เพื่อความปลอดภัย",
    },
    { status: 410 }
  );
}
