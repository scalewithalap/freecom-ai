"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  AlertCircle,
  Plus,
  Percent,
  DollarSign,
  Copy,
  Trash2,
  Edit2,
  X,
  Gift,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

interface DiscountCode {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  usage_per_customer: number;
  times_used: number;
  starts_at: string;
  expires_at: string | null;
  first_purchase_only: boolean;
  is_active: boolean;
  total_savings: number;
}

const discountTypeOptions = [
  { value: "percentage", label: "Percentage Off", icon: Percent },
  { value: "fixed", label: "Fixed Amount", icon: DollarSign },
];

export default function AdminDiscountsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [discounts, setDiscounts] = useState<DiscountCode[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<DiscountCode | null>(
    null
  );
  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState("");

  // Form state
  const [formData, setFormData] = useState({
    code: "",
    description: "",
    discount_type: "percentage",
    discount_value: "",
    min_order_amount: "0",
    max_discount_amount: "",
    usage_limit: "",
    usage_per_customer: "1",
    starts_at: "",
    expires_at: "",
    first_purchase_only: false,
    is_active: true,
  });

  useEffect(() => {
    fetchDiscounts();
  }, []);

  async function fetchDiscounts() {
    try {
      const authRes = await fetch("/api/admin/auth");
      const authData = await authRes.json();

      if (!authData.isAdmin) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setIsAdmin(true);

      const res = await fetch("/api/admin/discounts");
      if (res.ok) {
        const data = await res.json();
        setDiscounts(data.discounts || []);
      }
    } catch {
      setIsAdmin(false);
    } finally {
      setLoading(false);
    }
  }

  const resetForm = () => {
    setFormData({
      code: "",
      description: "",
      discount_type: "percentage",
      discount_value: "",
      min_order_amount: "0",
      max_discount_amount: "",
      usage_limit: "",
      usage_per_customer: "1",
      starts_at: "",
      expires_at: "",
      first_purchase_only: false,
      is_active: true,
    });
    setError("");
  };

  const openCreateModal = () => {
    resetForm();
    setEditingDiscount(null);
    setShowCreateModal(true);
  };

  const openEditModal = (discount: DiscountCode) => {
    setEditingDiscount(discount);
    setFormData({
      code: discount.code,
      description: discount.description || "",
      discount_type: discount.discount_type,
      discount_value: String(discount.discount_value),
      min_order_amount: String(discount.min_order_amount),
      max_discount_amount: discount.max_discount_amount
        ? String(discount.max_discount_amount)
        : "",
      usage_limit: discount.usage_limit ? String(discount.usage_limit) : "",
      usage_per_customer: String(discount.usage_per_customer),
      starts_at: discount.starts_at ? discount.starts_at.split("T")[0] : "",
      expires_at: discount.expires_at ? discount.expires_at.split("T")[0] : "",
      first_purchase_only: discount.first_purchase_only,
      is_active: discount.is_active,
    });
    setShowCreateModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFormLoading(true);

    try {
      const url = editingDiscount
        ? `/api/admin/discounts/${editingDiscount.id}`
        : "/api/admin/discounts";

      const res = await fetch(url, {
        method: editingDiscount ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          starts_at: formData.starts_at
            ? new Date(formData.starts_at).toISOString()
            : null,
          expires_at: formData.expires_at
            ? new Date(formData.expires_at).toISOString()
            : null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to save discount");
        return;
      }

      setShowCreateModal(false);
      fetchDiscounts();
    } catch {
      setError("An error occurred");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this discount code?")) return;

    try {
      const res = await fetch(`/api/admin/discounts/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Discount deleted successfully!");
        fetchDiscounts();
      }
    } catch {
      toast.error("Failed to delete discount");
    }
  };

  const handleToggleActive = async (discount: DiscountCode) => {
    try {
      await fetch(`/api/admin/discounts/${discount.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !discount.is_active }),
      });
      toast.success(
        discount.is_active ? "Discount deactivated" : "Discount activated"
      );
      fetchDiscounts();
    } catch {
      toast.error("Failed to update discount");
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Copied: ${code}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-sm border border-gray-100">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="font-heading text-2xl font-bold mb-2">
            Access Denied
          </h1>
          <Link href="/">
            <Button className="bg-[#CB0000] hover:bg-purple-600 text-white">
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getDiscountBadge = (type: string, value: number) => {
    switch (type) {
      case "percentage":
        return `${value}% OFF`;
      case "fixed":
        return `$${value} OFF`;
      default:
        return "";
    }
  };

  const getStatusBadge = (discount: DiscountCode) => {
    const now = new Date();
    const starts = new Date(discount.starts_at);
    const expires = discount.expires_at ? new Date(discount.expires_at) : null;

    if (!discount.is_active) {
      return { text: "Inactive", color: "bg-gray-100 text-gray-600" };
    }
    if (starts > now) {
      return { text: "Scheduled", color: "bg-blue-100 text-blue-700" };
    }
    if (expires && expires < now) {
      return { text: "Expired", color: "bg-red-100 text-red-700" };
    }
    if (discount.usage_limit && discount.times_used >= discount.usage_limit) {
      return { text: "Limit Reached", color: "bg-yellow-100 text-yellow-700" };
    }
    return { text: "Active", color: "bg-green-100 text-green-700" };
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <main className="admin-main-content flex-1 p-8">
        <AdminHeader
          title="Discount Codes"
          subtitle="Create and manage promotional discounts"
          actions={
            <Button
              onClick={openCreateModal}
              className="bg-[#CB0000] hover:bg-purple-600"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Discount
            </Button>
          }
        />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Total Discounts</p>
            <p className="font-heading text-2xl font-bold text-[#070707]">
              {discounts.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Active</p>
            <p className="font-heading text-2xl font-bold text-green-600">
              {
                discounts.filter(
                  (d) =>
                    (d.is_active && !d.expires_at) ||
                    new Date(d.expires_at!) > new Date()
                ).length
              }
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Total Uses</p>
            <p className="font-heading text-2xl font-bold text-blue-600">
              {discounts.reduce((sum, d) => sum + d.times_used, 0)}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Total Savings</p>
            <p className="font-heading text-2xl font-bold text-purple-600">
              $
              {discounts
                .reduce((sum, d) => sum + d.total_savings, 0)
                .toFixed(2)}
            </p>
          </div>
        </div>

        {/* Discounts Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="font-heading text-lg font-bold text-[#070707]">
              All Discount Codes
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Code
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Discount
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Usage
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Expires
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Status
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {discounts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      No discount codes yet. Create your first one!
                    </td>
                  </tr>
                ) : (
                  discounts.map((discount) => {
                    const status = getStatusBadge(discount);
                    return (
                      <tr key={discount.id} className="hover:bg-gray-50">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[#070707]">
                              {discount.code}
                            </span>
                            <button
                              onClick={() => copyCode(discount.code)}
                              className="text-gray-400 hover:text-gray-600"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                          {discount.description && (
                            <p className="text-xs text-gray-500 mt-1">
                              {discount.description}
                            </p>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className="inline-flex px-2 py-1 text-xs font-bold rounded-full bg-[#CB0000]/10 text-[#CB0000]">
                            {getDiscountBadge(
                              discount.discount_type,
                              discount.discount_value
                            )}
                          </span>
                          {discount.min_order_amount > 0 && (
                            <p className="text-xs text-gray-500 mt-1">
                              Min: ${discount.min_order_amount}
                            </p>
                          )}
                        </td>
                        <td className="py-4 px-6 text-sm">
                          <span className="font-medium">
                            {discount.times_used}
                          </span>
                          {discount.usage_limit && (
                            <span className="text-gray-500">
                              {" "}
                              / {discount.usage_limit}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-600">
                          {discount.expires_at
                            ? formatDate(discount.expires_at)
                            : "Never"}
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${status.color}`}
                          >
                            {status.text}
                          </span>
                          {discount.first_purchase_only && (
                            <span className="inline-flex ml-1 px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-700">
                              1st Order
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleActive(discount)}
                              className={`p-1.5 rounded ${
                                discount.is_active
                                  ? "bg-green-100 text-green-700"
                                  : "bg-gray-100 text-gray-500"
                              } hover:opacity-80`}
                              title={
                                discount.is_active ? "Deactivate" : "Activate"
                              }
                            >
                              <Gift className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => openEditModal(discount)}
                              className="p-1.5 rounded bg-blue-100 text-blue-700 hover:opacity-80"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(discount.id)}
                              className="p-1.5 rounded bg-red-100 text-red-700 hover:opacity-80"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="font-heading text-xl font-bold">
                {editingDiscount
                  ? "Edit Discount Code"
                  : "Create Discount Code"}
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {error && (
                <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {/* Code & Description */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Discount Code *
                  </label>
                  <Input
                    type="text"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        code: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="SAVE20"
                    required
                    className="uppercase"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <Input
                    type="text"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Summer sale discount"
                  />
                </div>
              </div>

              {/* Discount Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Discount Type *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {discountTypeOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          discount_type: option.value,
                        })
                      }
                      className={`p-3 rounded-lg border-2 flex flex-col items-center gap-1 transition-colors ${
                        formData.discount_type === option.value
                          ? "border-[#CB0000] bg-[#CB0000]/5"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <option.icon className="w-5 h-5" />
                      <span className="text-sm font-medium">
                        {option.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Discount Value */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {formData.discount_type === "percentage"
                      ? "Percentage Off *"
                      : "Amount Off *"}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                      {formData.discount_type === "percentage" ? "%" : "$"}
                    </span>
                    <Input
                      type="number"
                      value={formData.discount_value}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          discount_value: e.target.value,
                        })
                      }
                      placeholder="20"
                      required
                      className="pl-8"
                      step="0.01"
                      min="0"
                      max={
                        formData.discount_type === "percentage"
                          ? "100"
                          : undefined
                      }
                    />
                  </div>
                </div>
                {formData.discount_type === "percentage" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Discount Amount
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                        $
                      </span>
                      <Input
                        type="number"
                        value={formData.max_discount_amount}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            max_discount_amount: e.target.value,
                          })
                        }
                        placeholder="50"
                        className="pl-8"
                        step="0.01"
                        min="0"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Min Order & Usage Limits */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Min Order Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                      $
                    </span>
                    <Input
                      type="number"
                      value={formData.min_order_amount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          min_order_amount: e.target.value,
                        })
                      }
                      placeholder="0"
                      className="pl-8"
                      step="0.01"
                      min="0"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Usage Limit
                  </label>
                  <Input
                    type="number"
                    value={formData.usage_limit}
                    onChange={(e) =>
                      setFormData({ ...formData, usage_limit: e.target.value })
                    }
                    placeholder="Unlimited"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Uses Per Customer
                  </label>
                  <Input
                    type="number"
                    value={formData.usage_per_customer}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        usage_per_customer: e.target.value,
                      })
                    }
                    placeholder="1"
                    min="1"
                  />
                </div>
              </div>

              {/* Date Range */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Starts At
                  </label>
                  <Input
                    type="date"
                    value={formData.starts_at}
                    onChange={(e) =>
                      setFormData({ ...formData, starts_at: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expires At
                  </label>
                  <Input
                    type="date"
                    value={formData.expires_at}
                    onChange={(e) =>
                      setFormData({ ...formData, expires_at: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Options */}
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.first_purchase_only}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        first_purchase_only: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-700">
                    First purchase only
                  </span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) =>
                      setFormData({ ...formData, is_active: e.target.checked })
                    }
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-700">Active</span>
                </label>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={formLoading}
                  className="bg-[#CB0000] hover:bg-purple-600"
                >
                  {formLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  {editingDiscount ? "Update Discount" : "Create Discount"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
