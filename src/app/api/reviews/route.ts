import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/audit";
import { isUuidString } from "@/lib/listing-utils";
import { isSlipAutoVerifyConfigured, verifyBankSlipAuto } from "@/lib/slip-verify";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const ALLOWED_SLIP_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SLIP_BYTES = 6 * 1024 * 1024; // 6 MB

function getBangkokMonth(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${y}-${m}`;
}

function hashWithPepper(value: string): string {
  const pepper =
    (process.env.KYC_HASH_PEPPER || "").trim() ||
    (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim() ||
    "siamxo-review-default-pepper";
  return crypto
    .createHmac("sha256", pepper)
    .update(value.trim().toLowerCase())
    .digest("hex");
}

function normalizePersonName(name: string): string {
  return name
    .toLowerCase()
    .replace(/^(นาย|นางสาว|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|mr\.?|mrs\.?|ms\.?)\s*/i, "")
    .replace(/[^a-zก-๙\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function receiverMatchesLegalName(
  receiverName: string,
  verifiedLegalName: string
): boolean {
  const r = normalizePersonName(receiverName);
  const v = normalizePersonName(verifiedLegalName);
  if (!r || !v) return true; // cannot compare reliably
  const rFirst = r.split(" ")[0] ?? "";
  const vFirst = v.split(" ")[0] ?? "";
  if (!rFirst || !vFirst) return true;
  if (r.includes(vFirst) || v.includes(rFirst)) return true;
  return rFirst === vFirst;
}

const EMPTY_STATS = {
  avgAccuracy: 0,
  avgShipping: 0,
  avgOverall: 0,
  count: 0,
  paymentVerifiedCount: 0,
};

export async function GET(req: NextRequest) {
  const sellerId = req.nextUrl.searchParams.get("sellerId") ?? "";
  const slipVerifyEnabled = isSlipAutoVerifyConfigured();
  const currentMonth = getBangkokMonth();

  if (!isUuidString(sellerId)) {
    return NextResponse.json({
      reviews: [],
      stats: EMPTY_STATS,
      slipVerifyEnabled,
      currentMonth,
      reviewedThisMonth: false,
    });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({
      reviews: [],
      stats: EMPTY_STATS,
      slipVerifyEnabled,
      currentMonth,
      reviewedThisMonth: false,
    });
  }

  const session = await getCurrentSession();
  let reviewedThisMonth = false;

  if (session && isUuidString(session.userId) && session.userId !== sellerId) {
    const { data: me } = await admin
      .from("profiles")
      .select("line_user_id")
      .eq("id", session.userId)
      .maybeSingle();

    const lineHash = me?.line_user_id
      ? hashWithPepper(`line:${String(me.line_user_id)}`)
      : null;

    const { data: existingByUser } = await admin
      .from("seller_reviews")
      .select("id")
      .eq("seller_id", sellerId)
      .eq("reviewer_id", session.userId)
      .eq("review_month", currentMonth)
      .maybeSingle();

    if (existingByUser) {
      reviewedThisMonth = true;
    } else if (lineHash) {
      const { data: existingByLine } = await admin
        .from("seller_reviews")
        .select("id")
        .eq("seller_id", sellerId)
        .eq("reviewer_line_hash", lineHash)
        .eq("review_month", currentMonth)
        .maybeSingle();
      if (existingByLine) reviewedThisMonth = true;
    }
  }

  const { data, error } = await admin
    .from("seller_reviews")
    .select(
      `
      id, accuracy_rating, shipping_rating, overall_rating, comment, created_at,
      payment_verified,
      reviewer:profiles!seller_reviews_reviewer_id_fkey(display_name, kyc_status, line_user_id, created_at),
      listing:listings!seller_reviews_listing_id_fkey(public_code, title)
    `
    )
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !Array.isArray(data)) {
    return NextResponse.json({
      reviews: [],
      stats: EMPTY_STATS,
      slipVerifyEnabled,
      currentMonth,
      reviewedThisMonth,
    });
  }

  const reviews = data.map((r) => {
    const rawRev = Array.isArray(r.reviewer) ? r.reviewer[0] : r.reviewer;
    const rawL = Array.isArray(r.listing) ? r.listing[0] : r.listing;
    const rev = (rawRev ?? {}) as {
      display_name?: string;
      kyc_status?: string;
      line_user_id?: string | null;
      created_at?: string;
    };
    const l = (rawL ?? {}) as { public_code?: number; title?: string };
    return {
      id: String(r.id),
      buyerName: String(rev.display_name ?? "ผู้เช่าบูชา"),
      reviewerKycVerified: rev.kyc_status === "verified",
      reviewerHasLine: Boolean(rev.line_user_id),
      reviewerJoinedMonth: rev.created_at ? String(rev.created_at).slice(0, 7) : "",
      paymentVerified: Boolean(r.payment_verified),
      listingCode: l.public_code ? String(l.public_code) : "",
      listingTitle: String(l.title ?? ""),
      accuracyRating: Number(r.accuracy_rating),
      shippingRating: Number(r.shipping_rating),
      overallRating: Number(r.overall_rating),
      comment: String(r.comment ?? ""),
      createdAt: String(r.created_at),
    };
  });

  const count = reviews.length;
  const paymentVerifiedCount = reviews.filter((x) => x.paymentVerified).length;
  const avgAccuracy = count
    ? Number((reviews.reduce((s, x) => s + x.accuracyRating, 0) / count).toFixed(2))
    : 0;
  const avgShipping = count
    ? Number((reviews.reduce((s, x) => s + x.shippingRating, 0) / count).toFixed(2))
    : 0;
  const avgOverall = count
    ? Number((reviews.reduce((s, x) => s + x.overallRating, 0) / count).toFixed(2))
    : 0;

  return NextResponse.json({
    reviews,
    stats: {
      avgAccuracy,
      avgShipping,
      avgOverall,
      count,
      paymentVerifiedCount,
    },
    slipVerifyEnabled,
    currentMonth,
    reviewedThisMonth,
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isUuidString(session.userId)) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนเขียนรีวิว" },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const contentType = req.headers.get("content-type") || "";
  let sellerId = "";
  let listingIdParam = "";
  let accuracyRating = 0;
  let shippingRating = 0;
  let comment = "";
  let slipFile: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    const fd = await req.formData().catch(() => null);
    if (!fd) {
      return NextResponse.json({ error: "ข้อมูลฟอร์มไม่ถูกต้อง" }, { status: 400 });
    }
    sellerId = String(fd.get("sellerId") ?? "").trim();
    listingIdParam = String(fd.get("listingId") ?? "").trim();
    accuracyRating = Math.min(
      5,
      Math.max(1, Math.round(Number(fd.get("accuracyRating") ?? 0)))
    );
    shippingRating = Math.min(
      5,
      Math.max(1, Math.round(Number(fd.get("shippingRating") ?? 0)))
    );
    comment = String(fd.get("comment") ?? "").trim().slice(0, 600);
    const rawSlip = fd.get("slip");
    if (rawSlip instanceof File && rawSlip.size > 0) {
      slipFile = rawSlip;
    }
  } else {
    const body = (await req.json().catch(() => ({}))) as {
      sellerId?: string;
      listingId?: string;
      accuracyRating?: number;
      shippingRating?: number;
      comment?: string;
    };
    sellerId = String(body.sellerId ?? "").trim();
    listingIdParam = String(body.listingId ?? "").trim();
    accuracyRating = Math.min(
      5,
      Math.max(1, Math.round(Number(body.accuracyRating ?? 0)))
    );
    shippingRating = Math.min(
      5,
      Math.max(1, Math.round(Number(body.shippingRating ?? 0)))
    );
    comment = String(body.comment ?? "").trim().slice(0, 600);
  }

  if (!isUuidString(sellerId)) {
    return NextResponse.json({ error: "ไม่พบข้อมูลร้านค้า" }, { status: 400 });
  }
  if (sellerId === session.userId) {
    return NextResponse.json(
      { error: "ไม่สามารถรีวิวร้านของตัวเองได้ครับ" },
      { status: 403 }
    );
  }

  const isNumeric = /^\d+$/.test(listingIdParam);
  if (!isNumeric && !isUuidString(listingIdParam)) {
    return NextResponse.json(
      { error: "กรุณาเลือกรายการที่ปิดการขายแล้ว" },
      { status: 400 }
    );
  }

  const currentMonth = getBangkokMonth();

  const [{ data: reviewerProfile }, { data: sellerProfile }, { data: listing }] =
    await Promise.all([
      admin
        .from("profiles")
        .select("line_user_id")
        .eq("id", session.userId)
        .maybeSingle(),
      admin
        .from("profiles")
        .select("verified_legal_name, kyc_status")
        .eq("id", sellerId)
        .maybeSingle(),
      isNumeric
        ? admin
            .from("listings")
            .select("id, public_code, seller_id, status")
            .eq("public_code", Number(listingIdParam))
            .maybeSingle()
        : admin
            .from("listings")
            .select("id, public_code, seller_id, status")
            .eq("id", listingIdParam)
            .maybeSingle(),
    ]);

  if (!listing || listing.seller_id !== sellerId) {
    return NextResponse.json(
      { error: "ไม่พบรายการนี้ในร้านที่เลือก" },
      { status: 404 }
    );
  }
  if (listing.status !== "sold") {
    return NextResponse.json(
      { error: "เขียนรีวิวได้เฉพาะรายการที่ปิดการขายแล้วเท่านั้นครับ" },
      { status: 400 }
    );
  }

  const reviewerLineHash = reviewerProfile?.line_user_id
    ? hashWithPepper(`line:${String(reviewerProfile.line_user_id)}`)
    : null;

  // Enforce 1 review per shop per calendar month (by account AND by linked LINE ID)
  const { data: monthByUser } = await admin
    .from("seller_reviews")
    .select("id")
    .eq("seller_id", sellerId)
    .eq("reviewer_id", session.userId)
    .eq("review_month", currentMonth)
    .maybeSingle();

  if (monthByUser) {
    return NextResponse.json(
      {
        error:
          "คุณรีวิวร้านนี้ไปแล้วในเดือนนี้ (จำกัดเดือนละ 1 ครั้งต่อบัญชี / บัญชี LINE)",
      },
      { status: 429 }
    );
  }

  if (reviewerLineHash) {
    const { data: monthByLine } = await admin
      .from("seller_reviews")
      .select("id")
      .eq("seller_id", sellerId)
      .eq("reviewer_line_hash", reviewerLineHash)
      .eq("review_month", currentMonth)
      .maybeSingle();

    if (monthByLine) {
      return NextResponse.json(
        {
          error:
            "บัญชี LINE นี้รีวิวร้านนี้ไปแล้วในเดือนนี้ (จำกัดเดือนละ 1 ครั้งต่อบัญชี LINE)",
        },
        { status: 429 }
      );
    }
  }

  // Optional slip check for "Payment Verified" badge — image is NEVER stored!
  let paymentVerified = false;
  let transRefHash: string | null = null;
  let senderHash: string | null = null;

  if (slipFile) {
    if (!ALLOWED_SLIP_TYPES.has(slipFile.type)) {
      return NextResponse.json(
        { error: "ไฟล์สลิปต้องเป็น JPG, PNG หรือ WebP เท่านั้น" },
        { status: 400 }
      );
    }
    if (slipFile.size > MAX_SLIP_BYTES) {
      return NextResponse.json(
        { error: "ไฟล์สลิปต้องมีขนาดไม่เกิน 6 MB" },
        { status: 400 }
      );
    }
    if (!isSlipAutoVerifyConfigured()) {
      return NextResponse.json(
        {
          error:
            "ระบบตรวจสลิปอัตโนมัติยังไม่เปิดใช้งาน — กรุณาส่งรีวิวแบบไม่แนบสลิปก่อนครับ",
        },
        { status: 400 }
      );
    }

    const verify = await verifyBankSlipAuto({
      file: slipFile,
      fileName: slipFile.name,
      skipAmountCheck: true,
    });

    if (!verify.verified || !verify.transRef) {
      return NextResponse.json(
        {
          error:
            verify.reason ||
            "ตรวจสลิปไม่ผ่าน กรุณาตรวจสอบรูปภาพ หรือส่งรีวิวแบบไม่แนบสลิปแทนได้ครับ",
        },
        { status: 400 }
      );
    }

    if (
      sellerProfile?.kyc_status === "verified" &&
      sellerProfile?.verified_legal_name &&
      verify.receiverName &&
      !receiverMatchesLegalName(
        verify.receiverName,
        String(sellerProfile.verified_legal_name)
      )
    ) {
      return NextResponse.json(
        {
          error:
            "ชื่อผู้รับบนสลิปไม่ตรงกับชื่อผู้ขายที่ยืนยัน KYC — สามารถส่งรีวิวแบบไม่แนบสลิปได้ครับ",
        },
        { status: 400 }
      );
    }

    const computedTransRefHash = hashWithPepper(`transref:${verify.transRef}`);
    const { data: dupSlip } = await admin
      .from("seller_reviews")
      .select("id")
      .eq("trans_ref_hash", computedTransRefHash)
      .maybeSingle();

    if (dupSlip) {
      return NextResponse.json(
        { error: "สลิปนี้ถูกใช้ยืนยันรีวิวไปแล้วครับ (1 สลิปใช้ได้ 1 ครั้ง)" },
        { status: 409 }
      );
    }

    paymentVerified = true;
    transRefHash = computedTransRefHash;
    const senderRaw = verify.senderAccount || verify.senderName || "";
    senderHash = senderRaw ? hashWithPepper(`sender:${senderRaw}`) : null;
  }

  const overallRating = Number(((accuracyRating + shippingRating) / 2).toFixed(2));
  const { error: insErr } = await admin.from("seller_reviews").insert({
    seller_id: sellerId,
    reviewer_id: session.userId,
    listing_id: listing.id,
    accuracy_rating: accuracyRating,
    shipping_rating: shippingRating,
    overall_rating: overallRating,
    comment,
    review_month: currentMonth,
    payment_verified: paymentVerified,
    trans_ref_hash: transRefHash,
    sender_hash: senderHash,
    reviewer_line_hash: reviewerLineHash,
  });

  if (insErr) {
    if (insErr.code === "23505") {
      const msg = `${insErr.message} ${insErr.details ?? ""}`.toLowerCase();
      if (msg.includes("trans_ref_hash")) {
        return NextResponse.json(
          { error: "สลิปนี้ถูกใช้ยืนยันรีวิวไปแล้วครับ" },
          { status: 409 }
        );
      }
      if (msg.includes("month") || msg.includes("line")) {
        return NextResponse.json(
          {
            error:
              "คุณรีวิวร้านนี้ไปแล้วในเดือนนี้ (จำกัดเดือนละ 1 ครั้งต่อบัญชี / บัญชี LINE)",
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: "คุณได้รีวิวรายการนี้ไปแล้ว" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: insErr.message }, { status: 500 });
  }

  // Recompute seller rating_avg and review_count on profiles
  const { data: allRatings } = await admin
    .from("seller_reviews")
    .select("overall_rating")
    .eq("seller_id", sellerId);

  if (Array.isArray(allRatings) && allRatings.length > 0) {
    const count = allRatings.length;
    const avg = Number(
      (
        allRatings.reduce((s, r) => s + Number(r.overall_rating ?? 0), 0) / count
      ).toFixed(2)
    );
    await admin
      .from("profiles")
      .update({ rating_avg: avg, review_count: count })
      .eq("id", sellerId);
  }

  void logAuditEvent(req, {
    actorId: session.userId,
    eventType: "review.submit",
    targetType: "listing",
    targetId: String(listing.public_code ?? listing.id),
    meta: {
      sellerId,
      accuracyRating,
      shippingRating,
      overallRating,
      reviewMonth: currentMonth,
      paymentVerified,
    },
  });

  return NextResponse.json({ ok: true, paymentVerified }, { status: 201 });
}
