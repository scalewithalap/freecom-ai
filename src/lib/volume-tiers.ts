/**
 * Volume Tier Discount System
 *
 * Provides automatic discounts based on cart quantity:
 * - 3-4 products: 5% off
 * - 5-7 products: 10% off
 * - 8+ products: 15% off
 */

export interface VolumeTier {
  minItems: number;
  maxItems: number | null;
  discountPercent: number;
  label: string;
}

// Volume tier configuration
export const VOLUME_TIERS: VolumeTier[] = [
  { minItems: 3, maxItems: 4, discountPercent: 5, label: "Starter Pack" },
  { minItems: 5, maxItems: 7, discountPercent: 10, label: "Power Pack" },
  { minItems: 8, maxItems: null, discountPercent: 15, label: "Ultimate Pack" },
];

/**
 * Get the volume tier for a given number of items
 */
export function getVolumeTier(itemCount: number): VolumeTier | null {
  for (const tier of VOLUME_TIERS) {
    if (
      itemCount >= tier.minItems &&
      (tier.maxItems === null || itemCount <= tier.maxItems)
    ) {
      return tier;
    }
  }
  return null;
}

/**
 * Calculate volume discount for a cart
 */
export function calculateVolumeDiscount(
  itemCount: number,
  subtotal: number
): {
  tier: VolumeTier | null;
  discountPercent: number;
  discountAmount: number;
  newTotal: number;
} {
  const tier = getVolumeTier(itemCount);

  if (!tier) {
    return {
      tier: null,
      discountPercent: 0,
      discountAmount: 0,
      newTotal: subtotal,
    };
  }

  const discountAmount = (subtotal * tier.discountPercent) / 100;
  const newTotal = subtotal - discountAmount;

  return {
    tier,
    discountPercent: tier.discountPercent,
    discountAmount: Math.round(discountAmount * 100) / 100, // Round to 2 decimals
    newTotal: Math.round(newTotal * 100) / 100,
  };
}

/**
 * Get the next tier progress information
 */
export function getNextTierProgress(itemCount: number): {
  currentTier: VolumeTier | null;
  nextTier: VolumeTier | null;
  itemsNeeded: number;
  message: string;
} | null {
  const currentTier = getVolumeTier(itemCount);

  // Find the next tier
  let nextTier: VolumeTier | null = null;
  for (const tier of VOLUME_TIERS) {
    if (itemCount < tier.minItems) {
      nextTier = tier;
      break;
    }
  }

  if (!nextTier) {
    // Already at max tier
    if (currentTier) {
      return {
        currentTier,
        nextTier: null,
        itemsNeeded: 0,
        message: `You're at the maximum ${currentTier.discountPercent}% volume discount!`,
      };
    }
    return null;
  }

  const itemsNeeded = nextTier.minItems - itemCount;

  let message: string;
  if (currentTier) {
    message = `Add ${itemsNeeded} more item${itemsNeeded !== 1 ? "s" : ""} to upgrade to ${nextTier.discountPercent}% off!`;
  } else {
    message = `Add ${itemsNeeded} more item${itemsNeeded !== 1 ? "s" : ""} to unlock ${nextTier.discountPercent}% volume discount!`;
  }

  return {
    currentTier,
    nextTier,
    itemsNeeded,
    message,
  };
}

/**
 * Format volume tier for display
 */
export function formatVolumeTierRange(tier: VolumeTier): string {
  if (tier.maxItems === null) {
    return `${tier.minItems}+ items`;
  }
  if (tier.minItems === tier.maxItems) {
    return `${tier.minItems} items`;
  }
  return `${tier.minItems}-${tier.maxItems} items`;
}
