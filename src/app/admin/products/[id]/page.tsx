"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { use } from "react";
import {
  Loader2,
  AlertCircle,
  ArrowLeft,
  Upload,
  X,
  Save,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { RichTextEditor } from "@/components/admin/RichTextEditor";

interface ProductFormData {
  name: string;
  slug: string;
  description: string;
  short_description: string;
  price: string;
  original_price: string;
  paddle_price_id: string;
  category: string;
  category_label: string;
  format: string;
  format_label: string;
  image_url: string;
  gallery_images: string[];
  video_url: string;
  download_url: string;
  featured: boolean;
  bestseller: boolean;
  is_subscriber_exclusive: boolean;
  is_active: boolean;
  specs: { label: string; value: string }[];
  features: string[];
  what_you_get: string[];
  faq: { question: string; answer: string }[];
}

const defaultFormData: ProductFormData = {
  name: "",
  slug: "",
  description: "",
  short_description: "",
  price: "",
  original_price: "",
  paddle_price_id: "",
  category: "business",
  category_label: "Business & Startups",
  format: "ebook",
  format_label: "E-Book",
  image_url: "",
  gallery_images: [],
  video_url: "",
  download_url: "",
  featured: false,
  bestseller: false,
  is_subscriber_exclusive: false,
  is_active: true,
  specs: [],
  features: [],
  what_you_get: [],
  faq: [],
};

export default function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState<ProductFormData>(defaultFormData);
  const [categories, setCategories] = useState<
    { value: string; label: string }[]
  >([]);
  const [formats, setFormats] = useState<{ value: string; label: string }[]>(
    []
  );

  useEffect(() => {
    async function checkAdminAndFetch() {
      try {
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();

        if (!authData.isAdmin) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        setIsAdmin(true);

        // Fetch product, categories, and formats in parallel
        const [productRes, catRes, fmtRes] = await Promise.all([
          fetch(`/api/admin/products/${id}`),
          fetch("/api/admin/categories"),
          fetch("/api/admin/formats"),
        ]);

        // Load categories
        if (catRes.ok) {
          const catData = await catRes.json();
          const cats = (catData.categories || [])
            .filter((c: { is_active: boolean }) => c.is_active)
            .map((c: { slug: string; name: string }) => ({
              value: c.slug,
              label: c.name,
            }));
          setCategories(cats);
        }

        // Load formats
        if (fmtRes.ok) {
          const fmtData = await fmtRes.json();
          const fmts = (fmtData.formats || [])
            .filter((f: { is_active: boolean }) => f.is_active)
            .map((f: { slug: string; name: string }) => ({
              value: f.slug,
              label: f.name,
            }));
          setFormats(fmts);
        }

        // Load product data
        if (productRes.ok) {
          const data = await productRes.json();
          const p = data.product;
          setFormData({
            name: p.name || "",
            slug: p.slug || "",
            description: p.description || "",
            short_description: p.short_description || "",
            price: String(p.price || ""),
            original_price: p.original_price ? String(p.original_price) : "",
            paddle_price_id: p.paddle_price_id || "",
            category: p.category || "",
            category_label: p.category_label || "",
            format: p.format || "",
            format_label: p.format_label || "",
            image_url: p.image_url || "",
            gallery_images: p.gallery_images || [],
            video_url: p.video_url || "",
            download_url: p.download_url || "",
            featured: p.featured || false,
            bestseller: p.bestseller || false,
            is_subscriber_exclusive: p.is_subscriber_exclusive || false,
            is_active: p.is_active !== false,
            specs: p.specs || [],
            features: p.features || [],
            what_you_get: p.what_you_get || [],
            faq: p.faq || [],
          });
        } else {
          toast.error("Failed to load product");
          router.push("/admin/products");
        }
      } catch (error) {
        console.error("Error:", error);
        setIsAdmin(false);
      }
      setLoading(false);
    }
    checkAdminAndFetch();
  }, [id, router]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append("file", file);
    formDataUpload.append("bucket", "product-images");
    formDataUpload.append("folder", "covers");

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formDataUpload,
      });

      if (res.ok) {
        const data = await res.json();
        setFormData((prev) => ({ ...prev, image_url: data.publicUrl }));
      } else {
        toast.error("Failed to upload image");
      }
    } catch {
      toast.error("Upload failed");
    }
    setUploading(false);
  };

  const handleDownloadUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append("file", file);
    formDataUpload.append("bucket", "products");
    formDataUpload.append("folder", "downloads");

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formDataUpload,
      });

      if (res.ok) {
        const data = await res.json();
        setFormData((prev) => ({ ...prev, download_url: data.path }));
      } else {
        toast.error("Failed to upload file");
      }
    } catch {
      toast.error("Upload failed");
    }
    setUploading(false);
  };

  const handleGalleryImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append("file", file);
    formDataUpload.append("bucket", "product-images");
    formDataUpload.append("folder", "gallery");

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formDataUpload,
      });

      if (res.ok) {
        const data = await res.json();
        setFormData((prev) => ({
          ...prev,
          gallery_images: [...prev.gallery_images, data.publicUrl],
        }));
      } else {
        toast.error("Failed to upload gallery image");
      }
    } catch {
      toast.error("Upload failed");
    }
    setUploading(false);
  };

  const removeGalleryImage = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      gallery_images: prev.gallery_images.filter((_, i) => i !== index),
    }));
  };

  const addSpec = () => {
    setFormData((prev) => ({
      ...prev,
      specs: [...prev.specs, { label: "", value: "" }],
    }));
  };

  const updateSpec = (
    index: number,
    field: "label" | "value",
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      specs: prev.specs.map((spec, i) =>
        i === index ? { ...spec, [field]: value } : spec
      ),
    }));
  };

  const removeSpec = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      specs: prev.specs.filter((_, i) => i !== index),
    }));
  };

  const addFeature = () => {
    setFormData((prev) => ({
      ...prev,
      features: [...prev.features, ""],
    }));
  };

  const updateFeature = (index: number, value: string) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.map((f, i) => (i === index ? value : f)),
    }));
  };

  const removeFeature = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index),
    }));
  };

  // FAQ management functions
  const addFaq = () => {
    setFormData((prev) => ({
      ...prev,
      faq: [...prev.faq, { question: "", answer: "" }],
    }));
  };

  const updateFaq = (
    index: number,
    field: "question" | "answer",
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      faq: prev.faq.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeFaq = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      faq: prev.faq.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price) || 0,
          original_price: formData.original_price
            ? parseFloat(formData.original_price)
            : null,
        }),
      });

      if (res.ok) {
        toast.success("Product updated successfully!");
        router.push("/admin/products");
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to save product");
      }
    } catch {
      toast.error("Failed to save product");
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-zh-primary animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-lg">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="font-heading text-2xl font-bold mb-2">
            Access Denied
          </h1>
          <Link href="/">
            <Button className="bg-zh-primary hover:bg-purple-600 text-white">
              Return to Homepage
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <main className="admin-main-content p-8">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/admin/products">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="font-heading text-3xl font-bold text-zh-headline">
              Edit Product
            </h1>
            <p className="text-gray-600">Update product details</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Info */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Basic Information
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Product Name *
                    </label>
                    <Input
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="e.g., MVP Playbook"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      URL Slug
                    </label>
                    <Input
                      value={formData.slug}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          slug: e.target.value,
                        }))
                      }
                      placeholder="mvp-playbook"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Short Description
                    </label>
                    <Input
                      value={formData.short_description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          short_description: e.target.value,
                        }))
                      }
                      placeholder="Brief tagline for the product"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Full Description
                    </label>
                    <RichTextEditor
                      value={formData.description}
                      onChange={(value) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: value,
                        }))
                      }
                      placeholder="Write detailed product description with rich formatting..."
                      minHeight={200}
                    />
                  </div>
                </div>
              </div>

              {/* Pricing */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">Pricing</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Price ($) *
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          price: e.target.value,
                        }))
                      }
                      placeholder="29.00"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Original Price ($)
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.original_price}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          original_price: e.target.value,
                        }))
                      }
                      placeholder="49.00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Paddle Price ID
                    </label>
                    <Input
                      value={formData.paddle_price_id}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          paddle_price_id: e.target.value,
                        }))
                      }
                      placeholder="pri_xxxx"
                    />
                  </div>
                </div>
              </div>

              {/* Specifications */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-heading font-bold text-lg">
                    Specifications
                  </h2>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addSpec}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Spec
                  </Button>
                </div>

                <div className="space-y-3">
                  {formData.specs.map((spec, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={spec.label}
                        onChange={(e) =>
                          updateSpec(index, "label", e.target.value)
                        }
                        placeholder="Label (e.g., Pages)"
                        className="flex-1"
                      />
                      <Input
                        value={spec.value}
                        onChange={(e) =>
                          updateSpec(index, "value", e.target.value)
                        }
                        placeholder="Value (e.g., 50+)"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeSpec(index)}
                        className="text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {formData.specs.length === 0 && (
                    <p className="text-gray-400 text-sm text-center py-4">
                      No specifications added yet
                    </p>
                  )}
                </div>
              </div>

              {/* Features */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-heading font-bold text-lg">Features</h2>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addFeature}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Feature
                  </Button>
                </div>

                <div className="space-y-3">
                  {formData.features.map((feature, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={feature}
                        onChange={(e) => updateFeature(index, e.target.value)}
                        placeholder="Feature description"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeFeature(index)}
                        className="text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {formData.features.length === 0 && (
                    <p className="text-gray-400 text-sm text-center py-4">
                      No features added yet
                    </p>
                  )}
                </div>
              </div>

              {/* FAQs Section */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-heading font-bold text-lg">
                    Frequently Asked Questions
                  </h2>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addFaq}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add FAQ
                  </Button>
                </div>

                <div className="space-y-4">
                  {formData.faq.map((item, index) => (
                    <div
                      key={index}
                      className="border rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-start gap-2">
                        <Input
                          value={item.question}
                          onChange={(e) =>
                            updateFaq(index, "question", e.target.value)
                          }
                          placeholder="Question"
                          className="flex-1 font-medium"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeFaq(index)}
                          className="text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <Textarea
                        value={item.answer}
                        onChange={(e) =>
                          updateFaq(index, "answer", e.target.value)
                        }
                        placeholder="Answer"
                        rows={2}
                      />
                    </div>
                  ))}
                  {formData.faq.length === 0 && (
                    <p className="text-gray-400 text-sm text-center py-4">
                      No FAQs added yet
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Publish */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">Publish</h2>

                <div className="space-y-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          is_active: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span>Active (visible in store)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.featured}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          featured: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span>Featured product</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.bestseller}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          bestseller: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span>Bestseller badge</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_subscriber_exclusive}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          is_subscriber_exclusive: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-purple-500 accent-purple-600"
                    />
                    <span className="text-purple-600 font-medium">
                      ⭐ Premium Only (Subscribers)
                    </span>
                  </label>
                </div>

                <Separator className="my-4" />

                <Button
                  type="submit"
                  className="w-full bg-zh-primary hover:bg-purple-600 text-white"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  Update Product
                </Button>
              </div>

              {/* Category & Format */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Category & Format
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Category
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => {
                        const cat = categories.find(
                          (c) => c.value === e.target.value
                        );
                        setFormData((prev) => ({
                          ...prev,
                          category: e.target.value,
                          category_label: cat?.label || e.target.value,
                        }));
                      }}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      {categories.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Format
                    </label>
                    <select
                      value={formData.format}
                      onChange={(e) => {
                        const fmt = formats.find(
                          (f) => f.value === e.target.value
                        );
                        setFormData((prev) => ({
                          ...prev,
                          format: e.target.value,
                          format_label: fmt?.label || e.target.value,
                        }));
                      }}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      {formats.map((fmt) => (
                        <option key={fmt.value} value={fmt.value}>
                          {fmt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Product Image */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Product Image
                </h2>

                {formData.image_url ? (
                  <div className="relative">
                    <div className="relative w-full h-48 rounded-lg overflow-hidden">
                      <Image
                        src={formData.image_url}
                        alt="Product"
                        fill
                        className="object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, image_url: "" }))
                      }
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                    <Upload className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-500">
                      {uploading ? "Uploading..." : "Click to upload image"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                )}
              </div>

              {/* Gallery Images */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Gallery Images
                </h2>
                <p className="text-sm text-gray-500 mb-4">
                  Add additional product screenshots or images for the gallery
                </p>

                {/* Gallery Grid */}
                {formData.gallery_images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {formData.gallery_images.map((img, index) => (
                      <div
                        key={index}
                        className="relative aspect-square rounded-lg overflow-hidden border border-gray-200"
                      >
                        <Image
                          src={img}
                          alt={`Gallery ${index + 1}`}
                          fill
                          className="object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeGalleryImage(index)}
                          className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload Button */}
                <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                  <Upload className="w-6 h-6 text-gray-400 mb-1" />
                  <span className="text-sm text-gray-500">
                    {uploading ? "Uploading..." : "Add gallery image"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleGalleryImageUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              </div>

              {/* Video URL */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Product Video
                </h2>
                <p className="text-sm text-gray-500 mb-4">
                  Add a YouTube or Vimeo URL for product video
                </p>
                <Input
                  value={formData.video_url}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      video_url: e.target.value,
                    }))
                  }
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>

              {/* Download File */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Download File
                </h2>

                {formData.download_url ? (
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm truncate flex-1">
                      {formData.download_url}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, download_url: "" }))
                      }
                      className="p-1 text-red-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                    <Upload className="w-6 h-6 text-gray-400 mb-1" />
                    <span className="text-sm text-gray-500">
                      {uploading ? "Uploading..." : "Upload PDF/ZIP"}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.zip"
                      onChange={handleDownloadUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
