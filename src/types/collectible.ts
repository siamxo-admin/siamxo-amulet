export type AttributeFieldType = "select" | "text" | "number" | "boolean";

export interface AttributeOption {
  value: string;
  label: string;
}

export interface AttributeField {
  key: string;
  label: string;
  type: AttributeFieldType;
  placeholder?: string;
  filterable?: boolean;
  showOnCard?: boolean;
  options?: AttributeOption[];
}

export interface CatalogEntity {
  slug: string;
  nameTh: string;
  nameEn?: string;
  entityType: "category" | "monk" | "series";
  region?: string;
  aliases: string[];
  popular?: boolean;
  listingCount: number;
  medianPriceThb?: number;
  priceRangeThb?: [number, number];
  seoSummary: string;
  seoGuideParagraphs: string[];
  faqs: { question: string; answer: string }[];
}

export interface VerticalConfig {
  slug: string;
  brandName: string;
  brandTagline: string;
  nameTh: string;
  routeBase: string;
  primaryColor: string;
  accentColor: string;
  entityLabel: string;
  itemNoun: string;
  aiScanTitle: string;
  aiScanDisclaimer: string;
  aiSystemPrompt: string;
  attributes: AttributeField[];
  regions: string[];
  provinces: string[];
  entities: CatalogEntity[];
  seo: {
    homeTitle: string;
    homeDescription: string;
    entityTitleTemplate: string;
    entityDescriptionTemplate: string;
  };
}

export type ListingStatus = "active" | "paused" | "sold" | "hidden" | "flagged";
export type PriceType = "fixed" | "negotiable" | "call" | "show";

export interface Seller {
  id: string;
  shopSlug: string;
  displayName: string;
  province: string;
  kycVerified: boolean;
  joinedDate: string;
  ratingAvg: number;
  reviewCount: number;
  completedSales: number;
  responseRate: string;
  phone: string;
  lineId: string;
  bio: string;
  avatarColor: string;
  avatarUrl?: string;
  coverUrl?: string;
  googleMapsUrl?: string;
  planTier?: "free" | "pro" | "premium" | "premium_plus" | "admin";
  planExpiresAt?: string | null;
  visibilityStatus?: "normal" | "restricted" | "suspended";
}

export interface ListingMedia {
  id: string;
  url: string;
  label: string;
  tone: "gold" | "bronze" | "clay" | "silver" | "dark" | "jade";
  stampText: string;
  subText?: string;
}

export interface Listing {
  id: string;
  verticalSlug: string;
  entitySlug: string;
  sellerId: string;
  title: string;
  description: string;
  priceThb: number;
  priceType: PriceType;
  status: ListingStatus;
  province: string;
  region: string;
  attributes: Record<string, string | number | boolean | undefined>;
  media: ListingMedia[];
  isFeatured: boolean;
  featuredUntil?: string;
  expiresAt?: string;
  lastBumpedAt: string;
  createdAt: string;
  viewCount: number;
  contactClickCount: number;
  tags: string[];
}

export interface KnowledgeArticle {
  slug: string;
  title: string;
  excerpt: string;
  entitySlug: string;
  readTimeMinutes: number;
  publishedAt: string;
  sections: {
    heading: string;
    body: string;
  }[];
  faqs: { question: string; answer: string }[];
}

export interface AiScanResult {
  mode: "live" | "demo";
  suggestedTitle: string;
  monkName?: string;
  categoryEntitySlug: string;
  categoryNameTh: string;
  yearLabel?: string;
  /** True when AI actually read engraved text (name/temple/year) on the amulet; false when guessing from shape/material only */
  hasVisibleText?: boolean;
  visibleCodes?: string[];
  confidenceNote: string;
  keyObservations: string[];
  extractedAttributes: Record<string, string | number | boolean | undefined>;
  suggestedDescription: string;
  suggestedTags: string[];
  disclaimer: string;
}

export type BundleStatus = "active" | "sold" | "archived";

export interface BundleListingItem {
  /** Database UUID for relational operations */
  dbId: string;
  /** Public route ID (public_code ?? dbId) for /item/[id] */
  id: string;
  title: string;
  priceThb: number;
  priceType: PriceType;
  status: ListingStatus;
  thumbUrl: string;
  entitySlug: string;
  province: string;
}

export interface BundleView {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  bundlePriceThb: number;
  originalTotalThb: number;
  discountThb: number;
  discountPct: number;
  status: BundleStatus;
  /** True only when bundle is active AND all constituent listings (>=2) are active with fixed price */
  isAvailable: boolean;
  unavailableReason?: string;
  createdAt: string;
  items: BundleListingItem[];
  seller: Seller;
}
