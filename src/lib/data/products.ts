/**
 * Products Data Layer
 *
 * This module provides async functions to fetch products, categories, formats,
 * and bundles from Supabase via the API endpoints.
 *
 * All functions are async and return data compatible with existing app logic.
 * Includes backwards-compatible sync fallbacks that return empty arrays.
 */

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface ProductSpec {
  label: string;
  value: string;
  icon: string;
}

export interface ProductFAQ {
  question: string;
  answer: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription: string;
  price: number;
  originalPrice?: number;
  paddlePriceId: string;
  category: "business" | "mindset" | "ai" | "productivity" | "bundle";
  categoryLabel: string;
  format:
    | "ebook"
    | "notion"
    | "prompt-pack"
    | "course"
    | "templates"
    | "bundle";
  formatLabel: string;
  image: string;
  galleryImages?: string[];
  videoUrl?: string;
  featured: boolean;
  bestseller: boolean;
  isSubscriberExclusive?: boolean;
  specs: ProductSpec[];
  features: string[];
  whatYouGet: string[];
  faq: ProductFAQ[];
  downloadUrl: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  label: string;
  count: number;
}

export interface Format {
  id: string;
  label: string;
}

export interface Bundle {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription?: string;
  price: number;
  originalPrice: number;
  paddlePriceId: string;
  image: string;
  featured: boolean;
  bonusContent?: string[];
  faq: ProductFAQ[];
  includedProducts: Product[];
  productCount: number;
  totalValue: number;
  savings: number;
  savingsPercent: number;
  whatYouGet?: string[];
}

// ============================================================================
// API DATA TRANSFORMERS
// ============================================================================

/**
 * Transform DB product to frontend Product interface
 */
function transformDBProduct(dbProduct: Record<string, unknown>): Product {
  return {
    id: String(dbProduct.id || ""),
    slug: String(dbProduct.slug || ""),
    name: String(dbProduct.name || ""),
    description: String(dbProduct.description || ""),
    shortDescription: String(
      dbProduct.short_description || dbProduct.shortDescription || ""
    ),
    price: Number(dbProduct.price) || 0,
    originalPrice: dbProduct.original_price
      ? Number(dbProduct.original_price)
      : undefined,
    paddlePriceId: String(
      dbProduct.paddle_price_id || dbProduct.paddlePriceId || ""
    ),
    category: (dbProduct.category as Product["category"]) || "business",
    categoryLabel: String(
      dbProduct.category_label || dbProduct.categoryLabel || ""
    ),
    format: (dbProduct.format as Product["format"]) || "ebook",
    formatLabel: String(dbProduct.format_label || dbProduct.formatLabel || ""),
    image: String(
      dbProduct.image_url || dbProduct.image || "/products/placeholder.png"
    ),
    galleryImages: Array.isArray(dbProduct.gallery_images)
      ? (dbProduct.gallery_images as string[])
      : undefined,
    videoUrl: dbProduct.video_url ? String(dbProduct.video_url) : undefined,
    featured: Boolean(dbProduct.featured),
    bestseller: Boolean(dbProduct.bestseller),
    isSubscriberExclusive: Boolean(dbProduct.is_subscriber_exclusive),
    specs: Array.isArray(dbProduct.specs)
      ? (dbProduct.specs as ProductSpec[])
      : [],
    features: Array.isArray(dbProduct.features)
      ? (dbProduct.features as string[])
      : [],
    whatYouGet: Array.isArray(dbProduct.what_you_get)
      ? (dbProduct.what_you_get as string[])
      : [],
    faq: Array.isArray(dbProduct.faq) ? (dbProduct.faq as ProductFAQ[]) : [],
    downloadUrl: String(dbProduct.download_url || dbProduct.downloadUrl || ""),
    createdAt: dbProduct.created_at ? String(dbProduct.created_at) : undefined,
    updatedAt: dbProduct.updated_at ? String(dbProduct.updated_at) : undefined,
  };
}

/**
 * Transform DB bundle to frontend Bundle interface
 */
function transformDBBundle(dbBundle: Record<string, unknown>): Bundle {
  const products = Array.isArray(dbBundle.products)
    ? (dbBundle.products as Record<string, unknown>[]).map(transformDBProduct)
    : [];

  // Parse what_you_get from bundle or generate from products
  const whatYouGet = Array.isArray(dbBundle.what_you_get)
    ? (dbBundle.what_you_get as string[])
    : products.map((p) => p.name);

  return {
    id: String(dbBundle.id || ""),
    slug: String(dbBundle.slug || ""),
    name: String(dbBundle.name || ""),
    description: String(dbBundle.description || ""),
    shortDescription: dbBundle.short_description
      ? String(dbBundle.short_description)
      : undefined,
    price: Number(dbBundle.price) || 0,
    originalPrice:
      Number(dbBundle.total_value) || Number(dbBundle.original_price) || 0,
    paddlePriceId: String(dbBundle.paddle_price_id || ""),
    image: String(dbBundle.image_url || "/products/bundle-placeholder.png"),
    featured: Boolean(dbBundle.featured),
    bonusContent: Array.isArray(dbBundle.bonus_content)
      ? (dbBundle.bonus_content as string[])
      : undefined,
    faq: Array.isArray(dbBundle.faq) ? (dbBundle.faq as ProductFAQ[]) : [],
    includedProducts: products,
    productCount: Number(dbBundle.product_count) || products.length,
    totalValue: Number(dbBundle.total_value) || 0,
    savings: Number(dbBundle.savings) || 0,
    savingsPercent: Number(dbBundle.savings_percent) || 0,
    whatYouGet: whatYouGet,
  };
}

// ============================================================================
// ASYNC FETCHER FUNCTIONS
// ============================================================================

/**
 * Fetch all active products from Supabase
 */
export async function fetchProducts(): Promise<Product[]> {
  try {
    const res = await fetch("/api/products", {
      next: { revalidate: 60 }, // Cache for 60 seconds
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch products: ${res.status}`);
    }

    const data = await res.json();
    return (data.products || []).map(transformDBProduct);
  } catch (error) {
    console.error("Error fetching products:", error);
    return [];
  }
}

/**
 * Fetch featured products from Supabase
 */
export async function fetchFeaturedProducts(): Promise<Product[]> {
  try {
    const res = await fetch("/api/products?featured=true", {
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch featured products: ${res.status}`);
    }

    const data = await res.json();
    return (data.products || []).map(transformDBProduct);
  } catch (error) {
    console.error("Error fetching featured products:", error);
    return [];
  }
}

/**
 * Fetch a single product by slug
 */
export async function fetchProductBySlug(
  slug: string
): Promise<Product | null> {
  try {
    const res = await fetch(`/api/products/${slug}`, {
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      if (res.status === 404) return null;
      throw new Error(`Failed to fetch product: ${res.status}`);
    }

    const data = await res.json();
    return data.product ? transformDBProduct(data.product) : null;
  } catch (error) {
    console.error(`Error fetching product ${slug}:`, error);
    return null;
  }
}

/**
 * Fetch all active bundles from Supabase
 */
export async function fetchBundles(): Promise<Bundle[]> {
  try {
    const res = await fetch("/api/bundles", {
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch bundles: ${res.status}`);
    }

    const data = await res.json();
    return (data.bundles || []).map(transformDBBundle);
  } catch (error) {
    console.error("Error fetching bundles:", error);
    return [];
  }
}

/**
 * Fetch categories from Supabase with product counts
 */
export async function fetchCategories(): Promise<Category[]> {
  try {
    const res = await fetch("/api/categories", {
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch categories: ${res.status}`);
    }

    const data = await res.json();
    return (data.categories || []).map(
      (cat: { id: string; name: string; label?: string; count: number }) => ({
        id: cat.id,
        label: cat.label || cat.name,
        count: cat.count || 0,
      })
    );
  } catch (error) {
    console.error("Error fetching categories:", error);
    return [{ id: "all", label: "All Products", count: 0 }];
  }
}

/**
 * Fetch formats from Supabase with product counts
 */
export async function fetchFormats(): Promise<Format[]> {
  try {
    const res = await fetch("/api/formats", {
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch formats: ${res.status}`);
    }

    const data = await res.json();
    return (data.formats || []).map(
      (fmt: { id: string; name: string; label?: string }) => ({
        id: fmt.id,
        label: fmt.label || fmt.name,
      })
    );
  } catch (error) {
    console.error("Error fetching formats:", error);
    return [{ id: "all", label: "All Formats" }];
  }
}

/**
 * Fetch and filter products
 */
export async function fetchFilteredProducts(
  categoryFilter: string = "all",
  formatFilter: string = "all",
  searchQuery: string = "",
  priceRange: [number, number] = [0, 1000]
): Promise<Product[]> {
  const products = await fetchProducts();

  return products.filter((product) => {
    const matchesCategory =
      categoryFilter === "all" ||
      product.category === categoryFilter ||
      (categoryFilter === "mindset" &&
        (product.category === "mindset" ||
          product.category === "productivity"));

    const matchesFormat =
      formatFilter === "all" || product.format === formatFilter;

    const matchesSearch =
      searchQuery === "" ||
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPrice =
      product.price >= priceRange[0] && product.price <= priceRange[1];

    return matchesCategory && matchesFormat && matchesSearch && matchesPrice;
  });
}
