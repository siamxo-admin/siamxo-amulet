"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import type { Listing, Seller } from "@/types/collectible";
import { ListingShareModal } from "@/components/ListingShareModal";

interface ShareCardGeneratorProps {
  listing: Listing;
  seller: Seller;
}

export function ShareCardGenerator({ listing, seller }: ShareCardGeneratorProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const shareSeller = {
    displayName: seller.displayName,
    phone: seller.phone,
    lineId: seller.lineId,
    province: seller.province,
    kycVerified: seller.kycVerified,
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#DCDCD6] bg-white px-4 text-[13.5px] font-semibold text-[#141413] hover:bg-[#F7F7F5] transition cursor-pointer"
      >
        <Share2 className="h-4 w-4 text-cerulean shrink-0" />
        <span>แชร์รายการนี้</span>
      </button>

      {modalOpen ? (
        <ListingShareModal
          listing={listing}
          seller={shareSeller}
          onClose={() => setModalOpen(false)}
        />
      ) : null}
    </>
  );
}
