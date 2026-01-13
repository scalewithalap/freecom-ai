"use client";

import { useState, useEffect, useCallback } from "react";
import {
  HelpCircle,
  Plus,
  Loader2,
  Trash2,
  Pencil,
  Star,
  Eye,
  EyeOff,
  FolderOpen,
  GripVertical,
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
import { Switch } from "@/components/ui/switch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";

interface FAQCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  icon: string;
  is_active: boolean;
}

interface FAQ {
  id: string;
  category_id: string | null;
  question: string;
  answer: string;
  display_order: number;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  category?: {
    id: string;
    name: string;
    slug: string;
    icon: string;
  } | null;
}

// Sortable FAQ Item Component
interface SortableFAQItemProps {
  faq: FAQ;
  onEdit: (faq: FAQ) => void;
  onDelete: (id: string) => void;
  onToggleFeatured: (faq: FAQ) => void;
  onToggleActive: (faq: FAQ) => void;
  actionLoading: string | null;
}

function SortableFAQItem({
  faq,
  onEdit,
  onDelete,
  onToggleFeatured,
  onToggleActive,
  actionLoading,
}: SortableFAQItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: faq.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <AccordionItem value={faq.id}>
        <div className="flex items-center border-b border-gray-50 last:border-0">
          <div
            {...attributes}
            {...listeners}
            className="p-3 text-gray-400 cursor-grab active:cursor-grabbing hover:text-gray-600 touch-none"
          >
            <GripVertical className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <AccordionTrigger className="py-4 pr-4 hover:no-underline">
              <div className="flex items-center gap-3 flex-1 text-left">
                <span className="font-medium text-us-headline">
                  {faq.question}
                </span>
                {faq.is_featured && (
                  <Badge className="bg-yellow-100 text-yellow-700 border-0 text-xs">
                    <Star className="w-3 h-3 mr-1 fill-yellow-500" />
                    Featured
                  </Badge>
                )}
                {!faq.is_active && (
                  <Badge className="bg-gray-100 text-gray-500 border-0 text-xs">
                    <EyeOff className="w-3 h-3 mr-1" />
                    Hidden
                  </Badge>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent className="pr-4 pb-4">
              <p className="text-gray-600 whitespace-pre-wrap">{faq.answer}</p>
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                <Button size="sm" variant="outline" onClick={() => onEdit(faq)}>
                  <Pencil className="w-3 h-3 mr-1" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onToggleFeatured(faq)}
                  className={
                    faq.is_featured ? "border-yellow-500 text-yellow-600" : ""
                  }
                >
                  <Star
                    className={`w-3 h-3 mr-1 ${faq.is_featured ? "fill-yellow-500" : ""}`}
                  />
                  {faq.is_featured ? "Unfeature" : "Feature"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onToggleActive(faq)}
                >
                  {faq.is_active ? (
                    <>
                      <EyeOff className="w-3 h-3 mr-1" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3 mr-1" />
                      Show
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onDelete(faq.id)}
                  disabled={actionLoading === faq.id}
                  className="border-red-500 text-red-500 hover:bg-red-50"
                >
                  {actionLoading === faq.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Trash2 className="w-3 h-3" />
                  )}
                </Button>
              </div>
            </AccordionContent>
          </div>
        </div>
      </AccordionItem>
    </div>
  );
}

// Sortable Category Item Component
interface SortableCategoryItemProps {
  category: FAQCategory;
  onEdit: (category: FAQCategory) => void;
  onDelete: (id: string) => void;
  actionLoading: string | null;
}

function SortableCategoryItem({
  category,
  onEdit,
  onDelete,
  actionLoading,
}: SortableCategoryItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0"
    >
      <div className="flex items-center gap-4">
        <div
          {...attributes}
          {...listeners}
          className="text-gray-400 cursor-grab active:cursor-grabbing hover:text-gray-600 touch-none"
        >
          <GripVertical className="w-4 h-4" />
        </div>
        <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
          <HelpCircle className="w-5 h-5 text-purple-600" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-us-headline">{category.name}</h4>
            <Badge variant="outline" className="text-xs">
              {category.slug}
            </Badge>
            {!category.is_active && (
              <Badge className="bg-gray-100 text-gray-500 border-0 text-xs">
                Hidden
              </Badge>
            )}
          </div>
          <p className="text-sm text-gray-500">
            {category.description || "No description"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onEdit(category)}
          className="border-purple-600 text-purple-600 hover:bg-purple-600/10"
        >
          <Pencil className="w-4 h-4" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onDelete(category.id)}
          disabled={actionLoading === category.id}
          className="border-red-500 text-red-500 hover:bg-red-50"
        >
          {actionLoading === category.id ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Trash2 className="w-4 h-4" />
          )}
        </Button>
      </div>
    </div>
  );
}

export default function AdminFAQsPage() {
  const [categories, setCategories] = useState<FAQCategory[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showFaqForm, setShowFaqForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FAQ | null>(null);
  const [editingCategory, setEditingCategory] = useState<FAQCategory | null>(
    null
  );
  const [success, setSuccess] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"faqs" | "categories">("faqs");

  // FAQ form state
  const [faqForm, setFaqForm] = useState({
    category_id: "",
    question: "",
    answer: "",
    display_order: 0,
    is_featured: false,
    is_active: true,
  });

  // Category form state
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    slug: "",
    description: "",
    display_order: 0,
    icon: "help-circle",
    is_active: true,
  });

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Handle drag end - reorder FAQs within a category
  const handleDragEnd = async (
    event: DragEndEvent,
    categoryId: string | null
  ) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    // Get the FAQs for this category
    const categoryFaqs = categoryId
      ? faqs.filter((f) => f.category_id === categoryId)
      : faqs.filter((f) => !f.category_id);

    const oldIndex = categoryFaqs.findIndex((f) => f.id === active.id);
    const newIndex = categoryFaqs.findIndex((f) => f.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Reorder locally
    const reorderedFaqs = arrayMove(categoryFaqs, oldIndex, newIndex);

    // Update display_order for all affected FAQs
    const updatedFaqs = reorderedFaqs.map((faq, index) => ({
      ...faq,
      display_order: index,
    }));

    // Update local state immediately for responsive UI
    setFaqs((prev) => {
      const otherFaqs = prev.filter((f) =>
        categoryId ? f.category_id !== categoryId : f.category_id
      );
      return [...otherFaqs, ...updatedFaqs].sort(
        (a, b) => a.display_order - b.display_order
      );
    });

    // Save to backend
    try {
      const res = await fetch("/api/admin/faqs/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: updatedFaqs.map((f) => ({
            id: f.id,
            display_order: f.display_order,
          })),
        }),
      });

      if (res.ok) {
        toast.success("FAQ order saved");
      } else {
        toast.error("Failed to save order");
        // Revert on error
        fetchData();
      }
    } catch (error) {
      console.error("Error saving FAQ order:", error);
      toast.error("Failed to save order");
      fetchData();
    }
  };

  // Handle category drag end - reorder categories
  const handleCategoryDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = categories.findIndex((c) => c.id === active.id);
    const newIndex = categories.findIndex((c) => c.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Reorder locally
    const reorderedCategories = arrayMove(categories, oldIndex, newIndex);

    // Update display_order for all affected categories
    const updatedCategories = reorderedCategories.map((cat, index) => ({
      ...cat,
      display_order: index,
    }));

    // Update local state immediately for responsive UI
    setCategories(updatedCategories);

    // Save to backend
    try {
      const res = await fetch("/api/admin/faqs/categories/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: updatedCategories.map((c) => ({
            id: c.id,
            display_order: c.display_order,
          })),
        }),
      });

      if (res.ok) {
        toast.success("Category order saved");
      } else {
        toast.error("Failed to save order");
        fetchData();
      }
    } catch (error) {
      console.error("Error saving category order:", error);
      toast.error("Failed to save order");
      fetchData();
    }
  };

  // Fetch data
  const fetchData = useCallback(async () => {
    try {
      const [faqsRes, categoriesRes] = await Promise.all([
        fetch("/api/admin/faqs"),
        fetch("/api/admin/faqs/categories"),
      ]);

      if (faqsRes.ok) {
        const data = await faqsRes.json();
        setFaqs(data.faqs || []);
      }

      if (categoriesRes.ok) {
        const data = await categoriesRes.json();
        setCategories(data.categories || []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reset FAQ form
  const resetFaqForm = () => {
    setFaqForm({
      category_id: "",
      question: "",
      answer: "",
      display_order: 0,
      is_featured: false,
      is_active: true,
    });
    setEditingFaq(null);
    setShowFaqForm(false);
  };

  // Reset category form
  const resetCategoryForm = () => {
    setCategoryForm({
      name: "",
      slug: "",
      description: "",
      display_order: 0,
      icon: "help-circle",
      is_active: true,
    });
    setEditingCategory(null);
    setShowCategoryForm(false);
  };

  // Handle FAQ submit
  const handleFaqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess(null);

    try {
      const url = editingFaq
        ? `/api/admin/faqs/${editingFaq.id}`
        : "/api/admin/faqs";
      const method = editingFaq ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...faqForm,
          category_id: faqForm.category_id || null,
        }),
      });

      if (res.ok) {
        setSuccess(
          editingFaq ? "FAQ updated successfully!" : "FAQ created successfully!"
        );
        resetFaqForm();
        fetchData();
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (error) {
      console.error("Error saving FAQ:", error);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle category submit
  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess(null);

    try {
      const method = editingCategory ? "PATCH" : "POST";
      const body = editingCategory
        ? { ...categoryForm, id: editingCategory.id }
        : categoryForm;

      const res = await fetch("/api/admin/faqs/categories", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setSuccess(
          editingCategory
            ? "Category updated successfully!"
            : "Category created successfully!"
        );
        resetCategoryForm();
        fetchData();
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (error) {
      console.error("Error saving category:", error);
    } finally {
      setSubmitting(false);
    }
  };

  // Delete FAQ
  const deleteFaq = async (id: string) => {
    if (!confirm("Are you sure you want to delete this FAQ?")) return;
    setActionLoading(id);

    try {
      const res = await fetch(`/api/admin/faqs/${id}`, { method: "DELETE" });
      if (res.ok) {
        setFaqs((prev) => prev.filter((f) => f.id !== id));
      }
    } catch (error) {
      console.error("Error deleting FAQ:", error);
    } finally {
      setActionLoading(null);
    }
  };

  // Delete category
  const deleteCategory = async (id: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this category? FAQs in this category will become uncategorized."
      )
    )
      return;
    setActionLoading(id);

    try {
      const res = await fetch(`/api/admin/faqs/categories?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCategories((prev) => prev.filter((c) => c.id !== id));
        fetchData(); // Refresh to update FAQ category relationships
      }
    } catch (error) {
      console.error("Error deleting category:", error);
    } finally {
      setActionLoading(null);
    }
  };

  // Edit FAQ
  const editFaq = (faq: FAQ) => {
    setFaqForm({
      category_id: faq.category_id || "",
      question: faq.question,
      answer: faq.answer,
      display_order: faq.display_order,
      is_featured: faq.is_featured,
      is_active: faq.is_active,
    });
    setEditingFaq(faq);
    setShowFaqForm(true);
  };

  // Edit category
  const editCategory = (category: FAQCategory) => {
    setCategoryForm({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
      display_order: category.display_order,
      icon: category.icon,
      is_active: category.is_active,
    });
    setEditingCategory(category);
    setShowCategoryForm(true);
  };

  // Toggle FAQ active status
  const toggleFaqActive = async (faq: FAQ) => {
    try {
      const res = await fetch(`/api/admin/faqs/${faq.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !faq.is_active }),
      });
      if (res.ok) {
        setFaqs((prev) =>
          prev.map((f) =>
            f.id === faq.id ? { ...f, is_active: !f.is_active } : f
          )
        );
      }
    } catch (error) {
      console.error("Error toggling FAQ:", error);
    }
  };

  // Toggle FAQ featured status
  const toggleFaqFeatured = async (faq: FAQ) => {
    try {
      const res = await fetch(`/api/admin/faqs/${faq.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_featured: !faq.is_featured }),
      });
      if (res.ok) {
        setFaqs((prev) =>
          prev.map((f) =>
            f.id === faq.id ? { ...f, is_featured: !f.is_featured } : f
          )
        );
      }
    } catch (error) {
      console.error("Error toggling FAQ featured:", error);
    }
  };

  // Group FAQs by category
  const groupedFaqs = categories.reduce(
    (acc, category) => {
      acc[category.id] = faqs.filter((f) => f.category_id === category.id);
      return acc;
    },
    {} as Record<string, FAQ[]>
  );

  return (
    <div className="flex min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <AdminHeader
            title="FAQ Management"
            subtitle="Create and manage frequently asked questions"
            actions={
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  onClick={() => setShowCategoryForm(true)}
                  className="border-purple-600 text-purple-600 hover:bg-purple-600/10"
                >
                  <FolderOpen className="w-4 h-4 mr-2" /> Add Category
                </Button>
                <Button
                  onClick={() => setShowFaqForm(true)}
                  className="bg-us-primary hover:bg-purple-600 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" /> Add FAQ
                </Button>
              </div>
            }
          />

          {/* Success Message */}
          {success && (
            <div className="bg-green-50 text-green-700 p-4 rounded-xl mb-6 border border-green-200">
              {success}
            </div>
          )}

          {/* Category Modal */}
          <Dialog
            open={showCategoryForm}
            onOpenChange={(open) => {
              if (!open) resetCategoryForm();
              setShowCategoryForm(open);
            }}
          >
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {editingCategory ? "Edit Category" : "New Category"}
                </DialogTitle>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  handleCategorySubmit(e);
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="categoryName">Category Name *</Label>
                    <Input
                      id="categoryName"
                      value={categoryForm.name}
                      onChange={(e) => {
                        setCategoryForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                          slug: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/^-|-$/g, ""),
                        }));
                      }}
                      placeholder="Billing & Payments"
                      required
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="categorySlug">Slug *</Label>
                    <Input
                      id="categorySlug"
                      value={categoryForm.slug}
                      onChange={(e) =>
                        setCategoryForm((prev) => ({
                          ...prev,
                          slug: e.target.value,
                        }))
                      }
                      placeholder="billing"
                      required
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="categoryDesc">Description</Label>
                  <Input
                    id="categoryDesc"
                    value={categoryForm.description}
                    onChange={(e) =>
                      setCategoryForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Questions about payments, invoices, and refunds"
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="categoryIcon">Icon</Label>
                    <Input
                      id="categoryIcon"
                      value={categoryForm.icon}
                      onChange={(e) =>
                        setCategoryForm((prev) => ({
                          ...prev,
                          icon: e.target.value,
                        }))
                      }
                      placeholder="credit-card"
                      className="mt-1"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Lucide icon name
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="categoryOrder">Display Order</Label>
                    <Input
                      id="categoryOrder"
                      type="number"
                      value={categoryForm.display_order}
                      onChange={(e) =>
                        setCategoryForm((prev) => ({
                          ...prev,
                          display_order: parseInt(e.target.value) || 0,
                        }))
                      }
                      className="mt-1"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <div className="flex items-center gap-3">
                      <Switch
                        id="categoryActive"
                        checked={categoryForm.is_active}
                        onCheckedChange={(checked) =>
                          setCategoryForm((prev) => ({
                            ...prev,
                            is_active: checked,
                          }))
                        }
                      />
                      <Label htmlFor="categoryActive">Active</Label>
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      resetCategoryForm();
                      setShowCategoryForm(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      submitting || !categoryForm.name || !categoryForm.slug
                    }
                    className="bg-purple-600 hover:bg-purple-600 text-white"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        {editingCategory
                          ? "Update Category"
                          : "Create Category"}
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* FAQ Modal */}
          <Dialog
            open={showFaqForm}
            onOpenChange={(open) => {
              if (!open) resetFaqForm();
              setShowFaqForm(open);
            }}
          >
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{editingFaq ? "Edit FAQ" : "New FAQ"}</DialogTitle>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  handleFaqSubmit(e);
                }}
                className="space-y-4"
              >
                <div>
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={faqForm.category_id}
                    onValueChange={(value) =>
                      setFaqForm((prev) => ({
                        ...prev,
                        category_id: value,
                      }))
                    }
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="question">Question *</Label>
                  <Input
                    id="question"
                    value={faqForm.question}
                    onChange={(e) =>
                      setFaqForm((prev) => ({
                        ...prev,
                        question: e.target.value,
                      }))
                    }
                    placeholder="How do I reset my password?"
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="answer">Answer *</Label>
                  <Textarea
                    id="answer"
                    value={faqForm.answer}
                    onChange={(e) =>
                      setFaqForm((prev) => ({
                        ...prev,
                        answer: e.target.value,
                      }))
                    }
                    placeholder="Provide a detailed answer to the question..."
                    required
                    className="mt-1"
                    rows={4}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="order">Display Order</Label>
                    <Input
                      id="order"
                      type="number"
                      value={faqForm.display_order}
                      onChange={(e) =>
                        setFaqForm((prev) => ({
                          ...prev,
                          display_order: parseInt(e.target.value) || 0,
                        }))
                      }
                      className="mt-1"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <div className="flex items-center gap-3">
                      <Switch
                        id="featured"
                        checked={faqForm.is_featured}
                        onCheckedChange={(checked) =>
                          setFaqForm((prev) => ({
                            ...prev,
                            is_featured: checked,
                          }))
                        }
                      />
                      <Label htmlFor="featured">Featured</Label>
                    </div>
                  </div>
                  <div className="flex items-end pb-2">
                    <div className="flex items-center gap-3">
                      <Switch
                        id="active"
                        checked={faqForm.is_active}
                        onCheckedChange={(checked) =>
                          setFaqForm((prev) => ({
                            ...prev,
                            is_active: checked,
                          }))
                        }
                      />
                      <Label htmlFor="active">Active</Label>
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      resetFaqForm();
                      setShowFaqForm(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      submitting ||
                      !faqForm.question ||
                      !faqForm.answer ||
                      !faqForm.category_id
                    }
                    className="bg-us-primary hover:bg-purple-600 text-white"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>{editingFaq ? "Update FAQ" : "Create FAQ"}</>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* Tabs */}
          <div className="flex items-center gap-2 mb-6">
            <button
              onClick={() => setActiveTab("faqs")}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === "faqs"
                  ? "bg-us-primary text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              FAQs ({faqs.length})
            </button>
            <button
              onClick={() => setActiveTab("categories")}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === "categories"
                  ? "bg-us-primary text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Categories ({categories.length})
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-us-primary animate-spin" />
            </div>
          ) : activeTab === "faqs" ? (
            /* FAQs List */
            <div className="space-y-6">
              {/* Grouped by Category */}
              {categories.map((category) => {
                const categoryFaqs = groupedFaqs[category.id] || [];
                if (categoryFaqs.length === 0) return null;

                return (
                  <div
                    key={category.id}
                    className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
                  >
                    <div className="p-4 border-b border-gray-100 bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                            <HelpCircle className="w-4 h-4 text-purple-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-us-headline">
                              {category.name}
                            </h3>
                            <p className="text-sm text-gray-500">
                              {categoryFaqs.length} FAQ
                              {categoryFaqs.length !== 1 ? "s" : ""} • Drag to
                              reorder
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(event) => handleDragEnd(event, category.id)}
                    >
                      <SortableContext
                        items={categoryFaqs.map((f) => f.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <Accordion type="single" collapsible className="w-full">
                          {categoryFaqs.map((faq) => (
                            <SortableFAQItem
                              key={faq.id}
                              faq={faq}
                              onEdit={editFaq}
                              onDelete={deleteFaq}
                              onToggleFeatured={toggleFaqFeatured}
                              onToggleActive={toggleFaqActive}
                              actionLoading={actionLoading}
                            />
                          ))}
                        </Accordion>
                      </SortableContext>
                    </DndContext>
                  </div>
                );
              })}

              {/* Empty State */}
              {faqs.length === 0 && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
                  <HelpCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="font-semibold text-gray-900 mb-2">
                    No FAQs yet
                  </h3>
                  <p className="text-gray-500 mb-4">
                    Get started by adding your first frequently asked question.
                  </p>
                  <Button
                    onClick={() => setShowFaqForm(true)}
                    className="bg-us-primary hover:bg-purple-600 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First FAQ
                  </Button>
                </div>
              )}
            </div>
          ) : (
            /* Categories List */
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h2 className="font-heading font-bold text-lg">
                  FAQ Categories ({categories.length})
                </h2>
              </div>

              {categories.length === 0 ? (
                <div className="p-12 text-center">
                  <FolderOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="font-semibold text-gray-900 mb-2">
                    No categories yet
                  </h3>
                  <p className="text-gray-500 mb-4">
                    Categories help organize your FAQs into logical groups.
                  </p>
                  <Button
                    onClick={() => setShowCategoryForm(true)}
                    variant="outline"
                    className="border-purple-600 text-purple-600"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Category
                  </Button>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleCategoryDragEnd}
                >
                  <SortableContext
                    items={categories.map((c) => c.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div>
                      {categories.map((category) => (
                        <SortableCategoryItem
                          key={category.id}
                          category={category}
                          onEdit={editCategory}
                          onDelete={deleteCategory}
                          actionLoading={actionLoading}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
