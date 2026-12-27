import type { Listing, Seller } from "@/types/collectible";

// Mock listings & sellers cleared — app reads 100% live data from Supabase.
export const MOCK_SELLERS: Seller[] = [];
export const MOCK_LISTINGS: Listing[] = [];

export function getSellerById(sellerId: string): Seller | undefined {
  return MOCK_SELLERS.find((s) => s.id === sellerId);
}

export function getListingById(id: string): Listing | undefined {
  return MOCK_LISTINGS.find((l) => l.id === id);
}
