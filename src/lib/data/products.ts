export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription: string;
  price: number;
  originalPrice?: number;
  paddlePriceId: string; // Paddle price ID for checkout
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
  galleryImages?: string[]; // Additional images for gallery
  videoUrl?: string; // YouTube or Vimeo URL for product video
  featured: boolean;
  bestseller: boolean;
  isSubscriberExclusive?: boolean; // If true, only subscribers can purchase
  specs: {
    label: string;
    value: string;
    icon: string;
  }[];
  features: string[];
  whatYouGet: string[];
  faq: {
    question: string;
    answer: string;
  }[];
  downloadUrl: string;
  createdAt?: string;
  updatedAt?: string;
}

export const products: Product[] = [
  {
    id: "1",
    slug: "mvp-playbook",
    name: "The MVP Playbook",
    description:
      "Your complete guide to building and launching minimum viable products that actually sell. Learn the exact framework used by successful founders to validate ideas fast, ship quickly, and iterate based on real customer feedback.",
    shortDescription: "Build & launch products that actually sell",
    price: 29,
    originalPrice: 49,
    paddlePriceId: "pri_01kcpzzesfvs6320g7vpzg17y1",
    category: "business",
    categoryLabel: "Wealth & Business",
    format: "ebook",
    formatLabel: "Ebook",
    image: "/products/mvp-playbook.png",
    featured: true,
    bestseller: true,
    specs: [
      { label: "Pages", value: "145", icon: "FileText" },
      { label: "Format", value: "PDF + EPUB", icon: "Download" },
      { label: "Updates", value: "Lifetime", icon: "RefreshCw" },
    ],
    features: [
      "Step-by-step MVP framework",
      "Real-world case studies",
      "Validation checklists",
      "Launch timeline templates",
    ],
    whatYouGet: [
      "145-page comprehensive guide",
      "10 MVP templates",
      "Validation worksheet",
      "Private community access",
    ],
    faq: [
      {
        question: "Is this for beginners?",
        answer:
          "Yes! This playbook is designed for both first-time founders and experienced entrepreneurs looking to streamline their process.",
      },
      {
        question: "What format is the ebook?",
        answer:
          "You'll receive both PDF and EPUB formats for flexible reading on any device.",
      },
    ],
    downloadUrl:
      "https://zxcotgbvquksjknogivh.supabase.co/storage/v1/object/sign/products/mvp-playbook.pdf?token=eyJraWQiOiJzdG9yYWdlLXVybC1zaWduaW5nLWtleV9kNjAxNTA4MS00MGZmLTQ1NGMtODk4My00NjEyZjk5NmI0MzQiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJwcm9kdWN0cy9tdnAtcGxheWJvb2sucGRmIiwiaWF0IjoxNzY2MDA2NzMyLCJleHAiOjMzMjcwNDcwNzMyfQ.8bhJn6ia-UYT5_SpY58howyhoLXI2mpaSkk4_n6aYwo",
  },
  {
    id: "2",
    slug: "ai-profit-mastery",
    name: "AI Profit Mastery",
    description:
      "Master the art of leveraging AI tools to automate your business, increase productivity, and unlock new revenue streams. This comprehensive course covers everything from prompt engineering to building AI-powered products.",
    shortDescription: "Leverage AI to automate & scale your business",
    price: 49,
    originalPrice: 99,
    paddlePriceId: "pri_REPLACE_WITH_PADDLE_PRICE_ID_2",
    category: "ai",
    categoryLabel: "AI & Tech",
    format: "course",
    formatLabel: "Video Course",
    image: "/products/ai-profit-mastery.png",
    featured: true,
    bestseller: true,
    specs: [
      { label: "Modules", value: "8", icon: "PlayCircle" },
      { label: "Hours", value: "4.5", icon: "Clock" },
      { label: "Resources", value: "25+", icon: "Folder" },
    ],
    features: [
      "8 video modules",
      "Prompt templates library",
      "AI tool comparison guide",
      "Revenue automation blueprints",
    ],
    whatYouGet: [
      "4.5 hours of video content",
      "50+ prompt templates",
      "AI tool stack guide",
      "Monthly updates",
    ],
    faq: [
      {
        question: "Do I need technical skills?",
        answer:
          "No coding required. We focus on no-code and low-code AI solutions.",
      },
      {
        question: "How long do I have access?",
        answer: "Lifetime access with all future updates included.",
      },
    ],
    downloadUrl: "/downloads/ai-profit-mastery.zip",
  },
  {
    id: "3",
    slug: "atomic-execution",
    name: "Atomic Execution",
    description:
      "Break free from productivity paralysis with the Atomic Execution system. Learn to identify high-leverage tasks, build unbreakable focus habits, and ship projects consistently without burning out.",
    shortDescription: "Master productivity without the burnout",
    price: 19,
    originalPrice: 39,
    paddlePriceId: "pri_REPLACE_WITH_PADDLE_PRICE_ID_3",
    category: "mindset",
    categoryLabel: "Mindset & Productivity",
    format: "ebook",
    formatLabel: "Ebook",
    image: "/products/atomic-execution.png",
    featured: true,
    bestseller: false,
    specs: [
      { label: "Pages", value: "98", icon: "FileText" },
      { label: "Format", value: "PDF", icon: "Download" },
      { label: "Worksheets", value: "12", icon: "ClipboardList" },
    ],
    features: [
      "The 4-quadrant priority system",
      "Focus block templates",
      "Weekly review framework",
      "Energy management guide",
    ],
    whatYouGet: [
      "98-page ebook",
      "12 downloadable worksheets",
      "Daily planning templates",
      "Habit tracker system",
    ],
    faq: [
      {
        question: "How is this different from other productivity books?",
        answer:
          "Atomic Execution focuses specifically on execution, not just planning. You'll learn systems that help you actually ship.",
      },
    ],
    downloadUrl: "/downloads/atomic-execution.pdf",
  },
  {
    id: "4",
    slug: "cold-email-scripts",
    name: "Cold Email Scripts",
    description:
      "50 battle-tested cold email templates that actually get responses. Each template includes subject lines, follow-up sequences, and personalization frameworks used by top sales professionals.",
    shortDescription: "Email templates that actually get responses",
    price: 25,
    originalPrice: 45,
    paddlePriceId: "pri_REPLACE_WITH_PADDLE_PRICE_ID_4",
    category: "business",
    categoryLabel: "Wealth & Business",
    format: "templates",
    formatLabel: "Templates",
    image: "/products/cold-email-scripts.png",
    featured: false,
    bestseller: true,
    specs: [
      { label: "Templates", value: "50", icon: "Mail" },
      { label: "Industries", value: "12", icon: "Building" },
      { label: "Follow-ups", value: "25", icon: "Reply" },
    ],
    features: [
      "50 proven templates",
      "A/B testing formulas",
      "Subject line swipe file",
      "Industry-specific versions",
    ],
    whatYouGet: [
      "50 email templates",
      "Subject line database",
      "Follow-up sequences",
      "Personalization guide",
    ],
    faq: [
      {
        question: "What industries are these for?",
        answer:
          "We include templates for SaaS, consulting, agencies, real estate, and 8 other industries.",
      },
    ],
    downloadUrl: "/downloads/cold-email-scripts.pdf",
  },
  {
    id: "5",
    slug: "notion-second-brain",
    name: "Notion Second Brain",
    description:
      "The ultimate Notion template system for capturing, organizing, and retrieving your knowledge. Build a second brain that grows with you and makes your ideas actionable.",
    shortDescription: "Your complete Notion knowledge system",
    price: 35,
    originalPrice: 65,
    paddlePriceId: "pri_REPLACE_WITH_PADDLE_PRICE_ID_5",
    category: "productivity",
    categoryLabel: "Mindset & Productivity",
    format: "notion",
    formatLabel: "Notion Template",
    image: "/products/notion-second-brain.png",
    featured: true,
    bestseller: false,
    specs: [
      { label: "Templates", value: "15", icon: "Layout" },
      { label: "Databases", value: "8", icon: "Database" },
      { label: "Automations", value: "10", icon: "Zap" },
    ],
    features: [
      "PARA method implementation",
      "Daily/weekly/monthly reviews",
      "Project management system",
      "Reading list tracker",
    ],
    whatYouGet: [
      "15 connected templates",
      "Video setup guide",
      "Workflow automations",
      "Free updates forever",
    ],
    faq: [
      {
        question: "Do I need Notion Pro?",
        answer: "No, this works perfectly with Notion's free plan.",
      },
    ],
    downloadUrl: "/downloads/notion-second-brain.zip",
  },
  {
    id: "6",
    slug: "prompt-engineering-pro",
    name: "Prompt Engineering Pro",
    description:
      "Master ChatGPT, Claude, and other AI tools with our comprehensive prompt engineering guide. Learn the science behind effective prompts and unlock the full potential of AI.",
    shortDescription: "Master AI prompts for any use case",
    price: 39,
    originalPrice: 79,
    paddlePriceId: "pri_REPLACE_WITH_PADDLE_PRICE_ID_6",
    category: "ai",
    categoryLabel: "AI & Tech",
    format: "prompt-pack",
    formatLabel: "Prompt Pack",
    image: "/products/prompt-engineering-pro.png",
    featured: false,
    bestseller: false,
    specs: [
      { label: "Prompts", value: "200+", icon: "MessageSquare" },
      { label: "Categories", value: "15", icon: "Tags" },
      { label: "Examples", value: "100+", icon: "FileCode" },
    ],
    features: [
      "200+ tested prompts",
      "Framework breakdowns",
      "Use case examples",
      "Regular updates",
    ],
    whatYouGet: [
      "200+ curated prompts",
      "Prompt engineering guide",
      "Category-sorted database",
      "Community access",
    ],
    faq: [
      {
        question: "Which AI tools does this work with?",
        answer:
          "Our prompts are optimized for ChatGPT, Claude, and Gemini. Most work across all platforms.",
      },
    ],
    downloadUrl: "/downloads/prompt-engineering-pro.pdf",
  },
  {
    id: "7",
    slug: "revenue-systems",
    name: "Revenue Systems",
    description:
      "Build predictable revenue systems for your business with proven frameworks for sales funnels, pricing strategies, and customer retention. From solopreneur to scale.",
    shortDescription: "Build predictable revenue for your business",
    price: 45,
    originalPrice: 89,
    paddlePriceId: "pri_REPLACE_WITH_PADDLE_PRICE_ID_7",
    category: "business",
    categoryLabel: "Wealth & Business",
    format: "ebook",
    formatLabel: "Ebook",
    image: "/products/revenue-systems.png",
    featured: false,
    bestseller: false,
    specs: [
      { label: "Pages", value: "180", icon: "FileText" },
      { label: "Frameworks", value: "12", icon: "Layers" },
      { label: "Templates", value: "8", icon: "FileSpreadsheet" },
    ],
    features: [
      "Pricing psychology guide",
      "Funnel blueprints",
      "Retention strategies",
      "Upsell/cross-sell systems",
    ],
    whatYouGet: [
      "180-page comprehensive guide",
      "12 revenue frameworks",
      "8 spreadsheet templates",
      "Case study library",
    ],
    faq: [
      {
        question: "Is this for product or service businesses?",
        answer:
          "Both! We cover strategies applicable to digital products, physical goods, and service-based businesses.",
      },
    ],
    downloadUrl: "/downloads/revenue-systems.pdf",
  },
];

export const categories = [
  { id: "all", label: "All Products", count: products.length },
  {
    id: "business",
    label: "Wealth & Business",
    count: products.filter((p) => p.category === "business").length,
  },
  {
    id: "mindset",
    label: "Mindset & Productivity",
    count: products.filter(
      (p) => p.category === "mindset" || p.category === "productivity"
    ).length,
  },
  {
    id: "ai",
    label: "AI & Tech",
    count: products.filter((p) => p.category === "ai").length,
  },
];

export const formats = [
  { id: "all", label: "All Formats" },
  { id: "ebook", label: "Ebooks" },
  { id: "notion", label: "Notion Templates" },
  { id: "prompt-pack", label: "Prompt Packs" },
  { id: "course", label: "Courses" },
  { id: "templates", label: "Templates" },
];

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getFeaturedProducts(): Product[] {
  return products.filter((p) => p.featured);
}

// DEPRECATED: Bundles are now fetched from Supabase via /api/bundles
// This function is kept for backward compatibility but returns empty array
export function getBundles(): Product[] {
  return [];
}

export function filterProducts(
  categoryFilter: string,
  formatFilter: string,
  searchQuery: string,
  priceRange: [number, number]
): Product[] {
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
