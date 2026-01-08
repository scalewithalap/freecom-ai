"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useParams } from "next/navigation";
import {
  Loader2,
  AlertCircle,
  ArrowLeft,
  Upload,
  X,
  Save,
  Package,
  Check,
  Plus,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { RichTextEditor } from "@/components/admin/RichTextEditor";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  original_price: number | null;
  image_url: string | null;
  format_label: string;
}

interface BundleFormData {
  name: string;
  slug: string;
  description: string;
  short_description: string;
  price: string;
  paddle_price_id: string;
  image_url: string;
  featured: boolean;
  bestseller: boolean;
  is_subscriber_exclusive: boolean;
  is_active: boolean;
  bonus_content: string;
  product_ids: string[];
  faq: { question: string; answer: string }[];
}

const defaultFormData: BundleFormData = {
  name: "",
  slug: "",
  description: "",
  short_description: "",
  price: "",
  paddle_price_id: "",
  image_url: "",
  featured: false,
  bestseller: false,
  is_subscriber_exclusive: false,
  is_active: true,
  bonus_content: "",
  product_ids: [],
  faq: [],
};

export default function BundleEditor() {
  const router = useRouter();
  const params = useParams();
  const bundleId = params?.id as string | undefined;
  const isEditing = !!bundleId;

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<BundleFormData>(defaultFormData);
  const [products, setProducts] = useState<Product[]>([]);
  const [uploading, setUploading] = useState(false);

  const fetchBundle = useCallback(async () => {
    if (!bundleId) return;

    try {
      const res = await fetch(`/api/admin/bundles/${bundleId}`);
      if (res.ok) {
        const data = await res.json();
        const bundle = data.bundle;
        setFormData({
          name: bundle.name || "",
          slug: bundle.slug || "",
          description: bundle.description || "",
          short_description: bundle.short_description || "",
          price: bundle.price?.toString() || "",
          paddle_price_id: bundle.paddle_price_id || "",
          image_url: bundle.image_url || "",
          featured: bundle.featured || false,
          bestseller: bundle.bestseller || false,
          is_subscriber_exclusive: bundle.is_subscriber_exclusive || false,
          is_active: bundle.is_active !== false,
          bonus_content: bundle.bonus_content || "",
          product_ids: bundle.product_ids || [],
          faq: bundle.faq || [],
        });
      }
    } catch (error) {
      console.error("Error fetching bundle:", error);
    }
  }, [bundleId]);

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

        // Fetch products for selection
        const productsRes = await fetch("/api/admin/products?active=true");
        if (productsRes.ok) {
          const productsData = await productsRes.json();
          // Filter out bundles from products list
          const nonBundleProducts = (productsData.products || []).filter(
            (p: { category: string }) => p.category !== "bundle"
          );
          setProducts(nonBundleProducts);
        }

        // Fetch existing bundle if editing
        if (bundleId) {
          await fetchBundle();
        }
      } catch (error) {
        console.error("Error:", error);
        setIsAdmin(false);
      }

      setLoading(false);
    }

    checkAdminAndFetch();
  }, [bundleId, fetchBundle]);

  const handleNameChange = (name: string) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    setFormData({ ...formData, name, slug });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const uploadFormData = new FormData();
      uploadFormData.append("file", file);
      uploadFormData.append("bucket", "product-images");
      uploadFormData.append("folder", "bundles");

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: uploadFormData,
      });

      if (res.ok) {
        const data = await res.json();
        setFormData({ ...formData, image_url: data.publicUrl });
      } else {
        console.error("Upload failed:", await res.text());
      }
    } catch (error) {
      console.error("Error uploading image:", error);
    }
    setUploading(false);
  };

  const toggleProduct = (productId: string) => {
    const currentIds = formData.product_ids;
    if (currentIds.includes(productId)) {
      setFormData({
        ...formData,
        product_ids: currentIds.filter((id) => id !== productId),
      });
    } else {
      setFormData({
        ...formData,
        product_ids: [...currentIds, productId],
      });
    }
  };

  const calculateTotalValue = () => {
    return formData.product_ids.reduce((sum, id) => {
      const product = products.find((p) => p.id === id);
      return sum + (product?.original_price || product?.price || 0);
    }, 0);
  };

  // FAQ Management Functions
  const addFaqItem = () => {
    setFormData({
      ...formData,
      faq: [...formData.faq, { question: "", answer: "" }],
    });
  };

  const updateFaqItem = (
    index: number,
    field: "question" | "answer",
    value: string
  ) => {
    const updatedFaq = [...formData.faq];
    updatedFaq[index] = { ...updatedFaq[index], [field]: value };
    setFormData({ ...formData, faq: updatedFaq });
  };

  const removeFaqItem = (index: number) => {
    setFormData({
      ...formData,
      faq: formData.faq.filter((_, i) => i !== index),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const url = isEditing
        ? `/api/admin/bundles/${bundleId}`
        : "/api/admin/bundles";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price) || 0,
        }),
      });

      if (res.ok) {
        router.push("/admin/bundles");
      }
    } catch (error) {
      console.error("Error saving bundle:", error);
    }

    setSaving(false);
  };

  const totalValue = calculateTotalValue();
  const bundlePrice = parseFloat(formData.price) || 0;
  const savings = totalValue - bundlePrice;
  const savingsPercent =
    totalValue > 0 ? Math.round((savings / totalValue) * 100) : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-zh-primary animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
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
          <p className="text-gray-600 mb-6">
            You do not have permission to access this page.
          </p>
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
      <AdminSidebar />

      <main className="admin-main-content p-8">
        <div className="mb-8">
          <Link
            href="/admin/bundles"
            className="inline-flex items-center text-gray-600 hover:text-zh-primary mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Bundles
          </Link>
          <h1 className="font-heading text-3xl font-bold text-zh-headline">
            {isEditing ? "Edit Bundle" : "Create Bundle"}
          </h1>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Info */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Basic Information
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Bundle Name *
                    </label>
                    <Input
                      value={formData.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="e.g., Ultimate Starter Bundle"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      URL Slug
                    </label>
                    <Input
                      value={formData.slug}
                      onChange={(e) =>
                        setFormData({ ...formData, slug: e.target.value })
                      }
                      placeholder="ultimate-starter-bundle"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Short Description
                    </label>
                    <Input
                      value={formData.short_description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          short_description: e.target.value,
                        })
                      }
                      placeholder="Brief description for cards"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Description
                    </label>
                    <RichTextEditor
                      value={formData.description}
                      onChange={(value) =>
                        setFormData({
                          ...formData,
                          description: value,
                        })
                      }
                      placeholder="Detailed bundle description..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Bonus Content
                    </label>
                    <Input
                      value={formData.bonus_content}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          bonus_content: e.target.value,
                        })
                      }
                      placeholder="e.g., Private community access, Priority support"
                    />
                  </div>
                </div>
              </div>

              {/* Products Selection */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Select Products ({formData.product_ids.length} selected)
                </h2>

                {products.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Package className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                    <p>No products available</p>
                  </div>
                ) : (
                  <div className="grid gap-3 max-h-96 overflow-y-auto">
                    {products.map((product) => {
                      const isSelected = formData.product_ids.includes(
                        product.id
                      );
                      return (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => toggleProduct(product.id)}
                          className={`flex items-center gap-4 p-4 rounded-lg border-2 transition-all text-left ${
                            isSelected
                              ? "border-zh-primary bg-red-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div
                            className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                              isSelected
                                ? "bg-zh-primary text-white"
                                : "bg-gray-100"
                            }`}
                          >
                            {isSelected && <Check className="w-4 h-4" />}
                          </div>
                          <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden shrink-0">
                            {product.image_url ? (
                              <Image
                                src={product.image_url}
                                alt={product.name}
                                width={48}
                                height={48}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package className="w-6 h-6 text-gray-400" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-zh-headline truncate">
                              {product.name}
                            </p>
                            <p className="text-sm text-gray-500">
                              {product.format_label}
                            </p>
                          </div>
                          <div className="text-right">
                            {product.original_price && (
                              <p className="text-sm text-gray-400 line-through">
                                ${product.original_price}
                              </p>
                            )}
                            <p className="font-semibold">
                              ${product.original_price || product.price}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Pricing */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="font-heading font-bold text-lg mb-4">Pricing</h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Bundle Price *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                        $
                      </span>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.price}
                        onChange={(e) =>
                          setFormData({ ...formData, price: e.target.value })
                        }
                        className="pl-8"
                        placeholder="99.00"
                        required
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Products Value</span>
                      <span className="font-medium">
                        ${totalValue.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Bundle Price</span>
                      <span className="font-medium">
                        ${bundlePrice.toFixed(2)}
                      </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="font-medium text-green-600">
                        Savings
                      </span>
                      <span className="font-bold text-green-600">
                        ${savings.toFixed(2)} ({savingsPercent}%)
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Paddle Price ID
                    </label>
                    <Input
                      value={formData.paddle_price_id}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          paddle_price_id: e.target.value,
                        })
                      }
                      placeholder="pri_XXXXX"
                    />
                  </div>
                </div>
              </div>

              {/* Image */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Bundle Image
                </h2>

                {formData.image_url ? (
                  <div className="relative">
                    <Image
                      src={formData.image_url}
                      alt="Bundle image"
                      width={300}
                      height={200}
                      className="w-full rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({ ...formData, image_url: "" })
                      }
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="block border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-zh-primary transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    {uploading ? (
                      <Loader2 className="w-8 h-8 mx-auto text-gray-400 animate-spin" />
                    ) : (
                      <>
                        <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                        <p className="text-sm text-gray-500">
                          Click to upload image
                        </p>
                      </>
                    )}
                  </label>
                )}
              </div>

              {/* FAQ Section */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-heading font-bold text-lg">FAQs</h2>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addFaqItem}
                    className="text-zh-primary border-zh-primary hover:bg-zh-primary hover:text-white"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add FAQ
                  </Button>
                </div>

                {formData.faq.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    No FAQs added yet. Click &quot;Add FAQ&quot; to create one.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {formData.faq.map((item, index) => (
                      <div
                        key={index}
                        className="border border-gray-200 rounded-lg p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-500">
                            FAQ {index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFaqItem(index)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Question
                          </label>
                          <Input
                            value={item.question}
                            onChange={(e) =>
                              updateFaqItem(index, "question", e.target.value)
                            }
                            placeholder="e.g., What's included in this bundle?"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Answer
                          </label>
                          <textarea
                            value={item.answer}
                            onChange={(e) =>
                              updateFaqItem(index, "answer", e.target.value)
                            }
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zh-primary focus:border-transparent"
                            placeholder="Enter the answer..."
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Status */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="font-heading font-bold text-lg mb-4">Status</h2>

                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          is_active: e.target.checked,
                        })
                      }
                      className="w-5 h-5 rounded border-gray-300 text-zh-primary focus:ring-zh-primary"
                    />
                    <span className="font-medium">
                      Active (visible on site)
                    </span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.featured}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          featured: e.target.checked,
                        })
                      }
                      className="w-5 h-5 rounded border-gray-300 text-zh-primary focus:ring-zh-primary"
                    />
                    <span className="font-medium">Featured bundle</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.bestseller}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          bestseller: e.target.checked,
                        })
                      }
                      className="w-5 h-5 rounded border-gray-300 text-zh-primary focus:ring-zh-primary"
                    />
                    <span className="font-medium">Bestseller badge</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_subscriber_exclusive}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          is_subscriber_exclusive: e.target.checked,
                        })
                      }
                      className="w-5 h-5 rounded border-gray-300 text-zh-primary focus:ring-zh-primary"
                    />
                    <div className="flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-purple-600" />
                      <span className="font-medium text-purple-600">
                        Premium Only (Subscribers)
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <Link href="/admin/bundles" className="flex-1">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                </Link>
                <Button
                  type="submit"
                  className="flex-1 bg-zh-primary hover:bg-purple-600 text-white"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  {isEditing ? "Save Changes" : "Create Bundle"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
