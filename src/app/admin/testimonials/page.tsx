"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  Star,
  Plus,
  Loader2,
  Trash2,
  Check,
  Award,
  Pencil,
} from "lucide-react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useDateTime } from "@/hooks/useDateTime";

interface Product {
  id: string;
  name: string;
  slug: string;
}

interface Testimonial {
  id: string;
  product_id: string;
  user_name: string;
  user_avatar: string | null;
  rating: number;
  title: string;
  content: string;
  is_verified_purchase: boolean;
  is_featured: boolean;
  is_approved: boolean;
  created_at: string;
  product_name?: string;
}

export default function AdminTestimonialsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Date formatting hook
  const { formatDate } = useDateTime();

  const [formData, setFormData] = useState({
    productId: "",
    userName: "",
    userEmail: "",
    rating: "5",
    title: "",
    content: "",
    isFeatured: true,
    isVerified: false,
  });

  // Fetch products and testimonials
  useEffect(() => {
    Promise.all([
      fetch("/api/products").then((res) => res.json()),
      fetch("/api/admin/reviews").then((res) => res.json()),
    ])
      .then(([productsData, reviewsData]) => {
        if (productsData.products) {
          setProducts(productsData.products);
        }
        if (reviewsData.reviews) {
          // Filter to show only admin-added testimonials
          const adminTestimonials = reviewsData.reviews.filter(
            (r: Testimonial) => r.user_avatar === null
          );
          setTestimonials(adminTestimonials);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const fetchTestimonials = async () => {
    const res = await fetch("/api/admin/reviews");
    const data = await res.json();
    if (data.reviews) {
      const adminTestimonials = data.reviews.filter(
        (r: Testimonial) => r.user_avatar === null
      );
      setTestimonials(adminTestimonials);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess(false);

    try {
      if (editingId) {
        // Update existing testimonial
        const res = await fetch(`/api/admin/reviews/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: formData.title,
            content: formData.content,
            rating: parseInt(formData.rating),
            is_featured: formData.isFeatured,
            is_verified_purchase: formData.isVerified,
          }),
        });

        if (res.ok) {
          setSuccess(true);
          resetForm();
          fetchTestimonials();
          setTimeout(() => {
            setShowForm(false);
            setSuccess(false);
          }, 1500);
        }
      } else {
        // Create new testimonial
        const res = await fetch("/api/admin/testimonials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            product_id: formData.productId,
            user_name: formData.userName,
            user_email: formData.userEmail,
            rating: parseInt(formData.rating),
            title: formData.title,
            content: formData.content,
            is_featured: formData.isFeatured,
            is_verified_purchase: formData.isVerified,
          }),
        });

        if (res.ok) {
          setSuccess(true);
          resetForm();
          fetchTestimonials();
          setTimeout(() => {
            setShowForm(false);
            setSuccess(false);
          }, 1500);
        }
      }
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      productId: "",
      userName: "",
      userEmail: "",
      rating: "5",
      title: "",
      content: "",
      isFeatured: true,
      isVerified: false,
    });
    setEditingId(null);
  };

  const editTestimonial = (testimonial: Testimonial) => {
    setFormData({
      productId: testimonial.product_id,
      userName: testimonial.user_name,
      userEmail: "",
      rating: testimonial.rating.toString(),
      title: testimonial.title,
      content: testimonial.content,
      isFeatured: testimonial.is_featured,
      isVerified: testimonial.is_verified_purchase,
    });
    setEditingId(testimonial.id);
    setShowForm(true);
  };

  const deleteTestimonial = async (id: string) => {
    if (!confirm("Are you sure you want to delete this testimonial?")) return;
    setActionLoading(id);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTestimonials((prev) => prev.filter((t) => t.id !== id));
      }
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setActionLoading(null);
    }
  };

  const getProductName = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    return product?.name || "Unknown Product";
  };

  return (
    <div className="flex min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <AdminHeader
            title="Testimonials"
            subtitle="Manage customer testimonials for products"
            actions={
              <Button
                onClick={() => setShowForm(true)}
                className="bg-us-primary hover:bg-purple-600 text-white"
              >
                <Plus className="w-4 h-4 mr-2" /> Add Testimonial
              </Button>
            }
          />

          {/* Testimonial Modal */}
          <Dialog
            open={showForm}
            onOpenChange={(open) => {
              if (!open) resetForm();
              setShowForm(open);
            }}
          >
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {editingId ? "Edit Testimonial" : "New Testimonial"}
                </DialogTitle>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  handleSubmit(e);
                }}
                className="space-y-4"
              >
                {success && (
                  <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm">
                    Testimonial {editingId ? "updated" : "added"} successfully!
                  </div>
                )}

                {/* Product Selection */}
                <div>
                  <Label htmlFor="product">Product *</Label>
                  <Select
                    value={formData.productId}
                    onValueChange={(value) =>
                      setFormData((prev) => ({ ...prev, productId: value }))
                    }
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select a product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="userName">Reviewer Name *</Label>
                    <Input
                      id="userName"
                      value={formData.userName}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          userName: e.target.value,
                        }))
                      }
                      placeholder="Jane Smith"
                      required
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="userEmail">Email (optional)</Label>
                    <Input
                      id="userEmail"
                      type="email"
                      value={formData.userEmail}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          userEmail: e.target.value,
                        }))
                      }
                      placeholder="jane@example.com"
                      className="mt-1"
                    />
                  </div>
                </div>

                {/* Rating */}
                <div>
                  <Label>Rating *</Label>
                  <div className="flex items-center gap-1 mt-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            rating: star.toString(),
                          }))
                        }
                        className="p-0.5 hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= parseInt(formData.rating)
                              ? "text-yellow-400 fill-yellow-400"
                              : "text-gray-200"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-sm text-gray-500 ml-2">
                      {formData.rating} star{formData.rating !== "1" ? "s" : ""}
                    </span>
                  </div>
                </div>

                <div>
                  <Label htmlFor="title">Review Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    placeholder="Great product!"
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="content">Review Content *</Label>
                  <Textarea
                    id="content"
                    value={formData.content}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        content: e.target.value,
                      }))
                    }
                    placeholder="What did they love about the product?"
                    required
                    className="mt-1"
                    rows={3}
                  />
                </div>

                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.isVerified}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          isVerified: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 text-green-500 rounded"
                    />
                    <span className="text-sm text-gray-700">
                      Verified Purchase
                    </span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.isFeatured}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          isFeatured: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 text-purple-600 rounded"
                    />
                    <span className="text-sm text-gray-700">Featured</span>
                  </label>
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      resetForm();
                      setShowForm(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      submitting ||
                      !formData.productId ||
                      !formData.userName ||
                      !formData.title ||
                      !formData.content
                    }
                    className="bg-us-primary hover:bg-purple-600 text-white"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {editingId ? "Updating..." : "Adding..."}
                      </>
                    ) : (
                      <>
                        {editingId ? "Update Testimonial" : "Add Testimonial"}
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* Testimonials List */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <h2 className="font-heading font-bold text-lg">
                Added Testimonials ({testimonials.length})
              </h2>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-us-primary animate-spin" />
              </div>
            ) : testimonials.length === 0 ? (
              <div className="text-center py-12">
                <Star className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No testimonials added yet</p>
                <p className="text-sm text-gray-400">
                  Click on Add Testimonial to create one.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {testimonials.map((testimonial) => (
                  <div
                    key={testimonial.id}
                    className="p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <div className="relative w-10 h-10 rounded-full overflow-hidden bg-linear-to-br from-us-primary to-purple-600 flex items-center justify-center shrink-0">
                        {testimonial.user_avatar ? (
                          <Image
                            src={testimonial.user_avatar}
                            alt={testimonial.user_name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <span className="text-white font-bold text-sm">
                            {testimonial.user_name.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-us-headline">
                            {testimonial.user_name}
                          </span>
                          {testimonial.is_verified_purchase && (
                            <Badge className="bg-green-100 text-green-700 border-0 text-xs">
                              <Check className="w-3 h-3 mr-1" />
                              Verified
                            </Badge>
                          )}
                          {testimonial.is_featured && (
                            <Badge className="bg-purple-600/10 text-purple-600 border-0 text-xs">
                              <Award className="w-3 h-3 mr-1" />
                              Featured
                            </Badge>
                          )}
                        </div>

                        {/* Stars */}
                        <div className="flex items-center gap-1 mb-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= testimonial.rating
                                  ? "text-yellow-400 fill-yellow-400"
                                  : "text-gray-200"
                              }`}
                            />
                          ))}
                          <span className="text-sm text-gray-500 ml-2">
                            {formatDate(testimonial.created_at)}
                          </span>
                        </div>

                        <h4 className="font-medium text-us-headline mb-1">
                          {testimonial.title}
                        </h4>
                        <p className="text-gray-600 text-sm line-clamp-2">
                          {testimonial.content}
                        </p>

                        <p className="text-xs text-gray-400 mt-2">
                          Product: {getProductName(testimonial.product_id)}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => editTestimonial(testimonial)}
                          className="border-purple-600 text-purple-600 hover:bg-purple-600/10"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteTestimonial(testimonial.id)}
                          disabled={actionLoading === testimonial.id}
                          className="border-red-500 text-red-500 hover:bg-red-50"
                        >
                          {actionLoading === testimonial.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
