import test from "node:test";
import assert from "node:assert/strict";
import {
  getPlanLimits,
  getSubscriptionAmountThb,
  getBillingCycleDays,
  resolveEffectivePlanTier,
  normalizePlanTier,
  isPaidTier,
  computeListingExpiresAt,
  LAUNCH_PROMO_FREE_LISTINGS,
} from "@/lib/plans";
import {
  buildPromptPayPayload,
  formatPromptPayDisplay,
} from "@/lib/promptpay";
import {
  getBangkokDayBounds,
  formatDurationRemainingThai,
} from "@/lib/bump-quota";
import { BOOST_PACKS, getBoostPack } from "@/lib/boost-packs";
import {
  isAllowedGoogleMapsUrl,
  buildGoogleMapsEmbedUrl,
} from "@/lib/google-maps";
import {
  guessRegionFromProvince,
  isUuidString,
} from "@/lib/listing-utils";
import {
  formatThb,
  normalizeThaiQuery,
  formatRelativeThai,
  formatThaiPhone,
  buildLineUrl,
  getPriceAnomalyWarning,
} from "@/lib/format";

// ============================================================================
// 1. Plans & Quotas (src/lib/plans.ts)
// ============================================================================
test("plans: tier limits match pricing specification", () => {
  const free = getPlanLimits("free");
  assert.equal(free.maxActiveListings, free.launchPromoActive ? LAUNCH_PROMO_FREE_LISTINGS : 4);
  assert.equal(free.maxPhotosPerListing, 4);
  assert.equal(free.photoFullEdgePx, 1080);
  assert.equal(free.allowHoverZoom, false);
  assert.equal(free.listingDurationDays, 30);
  assert.equal(free.canCreateBundle, false);
  assert.equal(free.canUseGoogleMaps, false);
  assert.equal(free.canBulkImport, false);
  assert.equal(free.dailyAiScanLimit, 5);
  assert.equal(free.dailyBumpLimit, 1);
  assert.equal(free.bumpCooldownHours, 24);
  assert.equal(free.hideAds, false);

  const pro = getPlanLimits("pro");
  assert.equal(pro.maxActiveListings, 50);
  assert.equal(pro.maxPhotosPerListing, 8);
  assert.equal(pro.photoFullEdgePx, 1800);
  assert.equal(pro.allowHoverZoom, true);
  assert.equal(pro.listingDurationDays, 60);
  assert.equal(pro.canCreateBundle, true);
  assert.equal(pro.maxActiveBundles, 3);
  assert.equal(pro.canBulkImport, false);
  assert.equal(pro.dailyAiScanLimit, 30);
  assert.equal(pro.dailyBumpLimit, 3);
  assert.equal(pro.bumpCooldownHours, 12);
  assert.equal(pro.hideAds, true);
  assert.equal(pro.hideCompetitorRelated, false);

  const premium = getPlanLimits("premium");
  assert.equal(premium.maxActiveListings, 200);
  assert.equal(premium.maxPhotosPerListing, 12);
  assert.equal(premium.listingDurationDays, 365);
  assert.equal(premium.maxActiveBundles, null);
  assert.equal(premium.canBulkImport, true);
  assert.equal(premium.dailyBumpLimit, 10);
  assert.equal(premium.bumpCooldownHours, 6);
  assert.equal(premium.hideCompetitorRelated, true);

  const premiumPlus = getPlanLimits("premium_plus");
  assert.equal(premiumPlus.maxActiveListings, 500);
  assert.equal(premiumPlus.dailyBumpLimit, 25);
  assert.equal(premiumPlus.bumpCooldownHours, 4);

  const admin = getPlanLimits("free", true);
  assert.equal(admin.tier, "admin");
  assert.equal(admin.maxActiveListings, null);
  assert.equal(admin.dailyBumpLimit, null);
  assert.equal(admin.bumpCooldownHours, 0);
});

test("plans: pricing amounts and cycle days", () => {
  assert.equal(getSubscriptionAmountThb("pro", "monthly"), 199);
  assert.equal(getSubscriptionAmountThb("pro", "yearly"), 1990);
  assert.equal(getSubscriptionAmountThb("premium", "monthly"), 299);
  assert.equal(getSubscriptionAmountThb("premium", "yearly"), 2990);
  assert.equal(getSubscriptionAmountThb("premium_plus", "monthly"), 499);
  assert.equal(getSubscriptionAmountThb("premium_plus", "yearly"), 4990);
  assert.equal(getBillingCycleDays("monthly"), 30);
  assert.equal(getBillingCycleDays("yearly"), 365);
});

test("plans: resolveEffectivePlanTier downgrades expired paid plans to free", () => {
  const past = new Date(Date.now() - 60_000).toISOString();
  const future = new Date(Date.now() + 86_400_000).toISOString();

  assert.equal(resolveEffectivePlanTier("pro", past, false), "free");
  assert.equal(resolveEffectivePlanTier("premium", past, false), "free");
  assert.equal(resolveEffectivePlanTier("premium_plus", past, false), "free");
  assert.equal(resolveEffectivePlanTier("pro", future, false), "pro");
  assert.equal(resolveEffectivePlanTier("pro", past, true), "admin");
  assert.equal(normalizePlanTier("unknown_tier"), "free");
  assert.equal(isPaidTier("free"), false);
  assert.equal(isPaidTier("pro"), true);
});

test("plans: computeListingExpiresAt respects tier duration", () => {
  const before = Date.now();
  const freeExp = Date.parse(computeListingExpiresAt("free"));
  const proExp = Date.parse(computeListingExpiresAt("pro"));
  const premExp = Date.parse(computeListingExpiresAt("premium"));
  const dayMs = 24 * 60 * 60 * 1000;

  assert.ok(Math.abs(freeExp - before - 30 * dayMs) < 5000);
  assert.ok(Math.abs(proExp - before - 60 * dayMs) < 5000);
  assert.ok(Math.abs(premExp - before - 365 * dayMs) < 5000);
});

// ============================================================================
// 2. PromptPay EMVCo QR (src/lib/promptpay.ts)
// ============================================================================
test("promptpay: builds valid BOT EMVCo payload for mobile, national ID, and e-wallet", () => {
  const mobilePayload = buildPromptPayPayload("081-234-5678", 199);
  assert.ok(mobilePayload);
  assert.ok(mobilePayload.startsWith("000201010212")); // Dynamic QR (12)
  assert.ok(mobilePayload.includes("A000000677010111"));
  assert.ok(mobilePayload.includes("01130066812345678"));
  assert.ok(mobilePayload.includes("5303764")); // THB
  assert.ok(mobilePayload.includes("5406199.00")); // Exact amount
  assert.ok(mobilePayload.includes("5802TH"));
  assert.match(mobilePayload, /6304[0-9A-F]{4}$/);

  // Static QR when amount omitted
  const staticPayload = buildPromptPayPayload("0812345678");
  assert.ok(staticPayload?.startsWith("000201010211"));
  assert.ok(!staticPayload?.includes("540"));

  // 13-digit National ID / Tax ID
  const taxPayload = buildPromptPayPayload("1-1007-01234-56-7", 299.5);
  assert.ok(taxPayload?.includes("02131100701234567"));
  assert.ok(taxPayload?.includes("5406299.50"));

  // 15-digit e-Wallet
  const walletPayload = buildPromptPayPayload("140000123456789", 29);
  assert.ok(walletPayload?.includes("0315140000123456789"));

  // Invalid targets
  assert.equal(buildPromptPayPayload(""), null);
  assert.equal(buildPromptPayPayload("12345"), null);
  assert.equal(buildPromptPayPayload("1812345678"), null); // 10 digits not starting with 0

  assert.equal(formatPromptPayDisplay("0812345678"), "081-234-5678");
  assert.equal(formatPromptPayDisplay("1100701234567"), "1-1007-01234-56-7");
});

// ============================================================================
// 3. Bump Quota & Boost Packs (src/lib/bump-quota.ts, src/lib/boost-packs.ts)
// ============================================================================
test("bump-quota: Bangkok day bounds and Thai duration formatting", () => {
  // 2026-12-29 23:30 UTC+7 = 2026-12-29T16:30:00Z
  const bounds = getBangkokDayBounds(new Date("2026-12-29T16:30:00Z"));
  assert.equal(bounds.dayStartIso, "2026-12-28T17:00:00.000Z");
  assert.equal(bounds.nextMidnightIso, "2026-12-29T17:00:00.000Z");

  assert.equal(formatDurationRemainingThai(30 * 60_000), "30 นาที");
  assert.equal(formatDurationRemainingThai(2 * 60 * 60_000), "2 ชั่วโมง");
  assert.equal(formatDurationRemainingThai((11 * 60 + 45) * 60_000), "11 ชม. 45 นาที");
});

test("boost-packs: all pack keys resolve cleanly", () => {
  assert.equal(BOOST_PACKS.length, 4);
  assert.equal(getBoostPack("bump")?.priceThb, 29);
  assert.equal(getBoostPack("featured_7d")?.featuredDays, 7);
  assert.equal(getBoostPack("featured_14d")?.priceThb, 169);
  assert.equal(getBoostPack("featured_30d")?.featuredDays, 30);
  assert.equal(getBoostPack("nonexistent"), undefined);
});

// ============================================================================
// 4. Google Maps URL Safety (src/lib/google-maps.ts)
// ============================================================================
test("google-maps: allows valid Google Maps URLs and blocks unsafe schemes/domains", () => {
  assert.equal(isAllowedGoogleMapsUrl("https://maps.app.goo.gl/abc123"), true);
  assert.equal(isAllowedGoogleMapsUrl("https://goo.gl/maps/abc123"), true);
  assert.equal(isAllowedGoogleMapsUrl("https://www.google.com/maps/place/Wat+Rakhang/@13.753,100.485,17z"), true);
  assert.equal(isAllowedGoogleMapsUrl("https://maps.google.co.th/?q=13.75,100.5"), true);

  // Must reject XSS / non-maps domains / arbitrary goo.gl redirects
  assert.equal(isAllowedGoogleMapsUrl("javascript:alert(1)"), false);
  assert.equal(isAllowedGoogleMapsUrl("https://goo.gl/evil-phishing"), false);
  assert.equal(isAllowedGoogleMapsUrl("https://evil.com/maps/place/test"), false);
  assert.equal(isAllowedGoogleMapsUrl("https://www.google.com/search?q=phishing"), false);
  assert.equal(isAllowedGoogleMapsUrl(""), false);

  const embedExact = buildGoogleMapsEmbedUrl(
    "https://www.google.com/maps/place/Test/@13.75,100.48,17z/data=!3d13.7531!4d100.4852",
    "กรุงเทพมหานคร"
  );
  assert.equal(embedExact, "https://maps.google.com/maps?q=13.7531,100.4852&z=16&output=embed");
  assert.equal(buildGoogleMapsEmbedUrl("https://evil.com", "กรุงเทพ"), null);
});

// ============================================================================
// 5. Listing Utils & Formatters (src/lib/listing-utils.ts, src/lib/format.ts)
// ============================================================================
test("listing-utils: region mapping and UUID check", () => {
  assert.equal(guessRegionFromProvince("เชียงใหม่"), "ภาคเหนือ");
  assert.equal(guessRegionFromProvince("สงขลา"), "ภาคใต้");
  assert.equal(guessRegionFromProvince("ขอนแก่น"), "ภาคอีสาน");
  assert.equal(guessRegionFromProvince("ชลบุรี"), "ภาคตะวันออก");
  assert.equal(guessRegionFromProvince("กาญจนบุรี"), "ภาคตะวันตก");
  assert.equal(guessRegionFromProvince("กรุงเทพมหานคร"), "ภาคกลาง");

  assert.equal(isUuidString("550e8400-e29b-41d4-a716-446655440000"), true);
  assert.equal(isUuidString("am-001"), false);
});

test("format: Thai currency, query normalization, phone, LINE URL, anomaly warning", () => {
  assert.equal(formatThb(15000), "฿15,000");
  assert.equal(normalizeThaiQuery("  ลพ.คูณ  วัดช้างไห้  "), "หลวงพ่อคูณ วัดช้างให้");
  assert.equal(normalizeThaiQuery("ลป.ทิม"), "หลวงปู่ทิม");
  assert.equal(formatThaiPhone("0812345678"), "081-234-5678");
  assert.equal(formatThaiPhone("021234567"), "02-123-4567");
  assert.equal(buildLineUrl("@siamxo"), "https://line.me/R/ti/p/%40siamxo");
  assert.equal(buildLineUrl("somchai99"), "https://line.me/ti/p/~somchai99");
  assert.equal(buildLineUrl("  "), "#");

  // Price anomaly warning triggers only for active fixed-price listing from unverified seller <30% median
  const warn = getPriceAnomalyWarning(
    { status: "active", priceType: "fixed", priceThb: 1000 } as never,
    { medianPriceThb: 10000 } as never,
    { kycVerified: false } as never
  );
  assert.ok(warn && warn.includes("70%"));

  const noWarnKyc = getPriceAnomalyWarning(
    { status: "active", priceType: "fixed", priceThb: 1000 } as never,
    { medianPriceThb: 10000 } as never,
    { kycVerified: true } as never
  );
  assert.equal(noWarnKyc, null);
});

test("format: formatRelativeThai uses real current clock (not hardcoded date)", () => {
  // Listing posted 3 days ago relative to actual Date.now()
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const label = formatRelativeThai(threeDaysAgo);
  assert.equal(label, "3 วันที่แล้ว");
});
