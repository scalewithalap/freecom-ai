"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  AlertCircle,
  ShoppingCart,
  Mail,
  Clock,
  Eye,
  Send,
  CheckCircle,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminCard } from "@/components/admin/AdminCard";
import { useDateTime } from "@/hooks/useDateTime";

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity?: number;
}

interface AbandonedCart {
  id: string;
  email: string | null;
  clerk_id: string | null;
  cart_items: CartItem[];
  total: number;
  recovery_emails_sent: number;
  recovered: boolean;
  created_at: string;
  updated_at: string;
}

export default function AbandonedCartsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [carts, setCarts] = useState<AbandonedCart[]>([]);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "recovered">(
    "pending"
  );

  // Date formatting hook
  const { formatDate } = useDateTime();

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

        // Fetch abandoned carts
        const res = await fetch("/api/admin/abandoned-carts");
        if (res.ok) {
          const data = await res.json();
          setCarts(data.carts || []);
        }
      } catch {
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    }

    checkAdminAndFetch();
  }, []);

  const handleSendRecoveryEmail = async (cartId: string) => {
    setSendingEmailId(cartId);
    try {
      const res = await fetch(
        `/api/admin/abandoned-carts/${cartId}/send-recovery`,
        {
          method: "POST",
        }
      );

      if (res.ok) {
        toast.success("Recovery email sent successfully");
        // Update local state
        setCarts((prev) =>
          prev.map((cart) =>
            cart.id === cartId
              ? { ...cart, recovery_emails_sent: cart.recovery_emails_sent + 1 }
              : cart
          )
        );
      } else {
        const error = await res.json();
        toast.error(error.message || "Failed to send recovery email");
      }
    } catch {
      toast.error("Failed to send recovery email");
    } finally {
      setSendingEmailId(null);
    }
  };

  const filteredCarts = carts.filter((cart) => {
    if (filter === "pending") return !cart.recovered;
    if (filter === "recovered") return cart.recovered;
    return true;
  });

  const stats = {
    total: carts.length,
    pending: carts.filter((c) => !c.recovered).length,
    recovered: carts.filter((c) => c.recovered).length,
    totalValue: carts.reduce((sum, c) => sum + (c.total || 0), 0),
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zh-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-gray-600">Admin access required.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content p-8 transition-all duration-300">
        <AdminHeader
          title="Abandoned Carts"
          subtitle="Track and recover abandoned shopping carts"
        />

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <AdminCard>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Abandoned</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <ShoppingCart className="w-8 h-8 text-gray-400" />
            </div>
          </AdminCard>
          <AdminCard>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Recovery</p>
                <p className="text-2xl font-bold text-amber-600">
                  {stats.pending}
                </p>
              </div>
              <Clock className="w-8 h-8 text-amber-400" />
            </div>
          </AdminCard>
          <AdminCard>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Recovered</p>
                <p className="text-2xl font-bold text-green-600">
                  {stats.recovered}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </AdminCard>
          <AdminCard>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Potential Revenue</p>
                <p className="text-2xl font-bold">
                  ${stats.totalValue.toFixed(2)}
                </p>
              </div>
              <RefreshCw className="w-8 h-8 text-purple-400" />
            </div>
          </AdminCard>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6">
          {(["all", "pending", "recovered"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f
                  ? "bg-zh-primary text-white"
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Carts Table */}
        <AdminCard noPadding>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Email
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Items
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Total
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Emails Sent
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Status
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Created
                  </th>
                  <th className="text-right py-4 px-6 text-sm font-semibold text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCarts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-500">
                      <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p>No abandoned carts found</p>
                    </td>
                  </tr>
                ) : (
                  filteredCarts.map((cart) => (
                    <tr key={cart.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-gray-400" />
                          <span className="text-sm">
                            {cart.email || "Anonymous"}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-sm">
                          {(cart.cart_items || []).length} item(s)
                          <button className="ml-2 text-xs text-zh-primary hover:underline">
                            <Eye className="w-3 h-3 inline" />
                          </button>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-medium">
                        ${(cart.total || 0).toFixed(2)}
                      </td>
                      <td className="py-4 px-6">
                        <Badge variant="outline">
                          {cart.recovery_emails_sent}
                        </Badge>
                      </td>
                      <td className="py-4 px-6">
                        <Badge
                          className={
                            cart.recovered
                              ? "bg-green-100 text-green-700 border-0"
                              : "bg-amber-100 text-amber-700 border-0"
                          }
                        >
                          {cart.recovered ? "Recovered" : "Pending"}
                        </Badge>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-500">
                        {formatDate(cart.created_at)}
                      </td>
                      <td className="py-4 px-6 text-right">
                        {!cart.recovered && cart.email && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSendRecoveryEmail(cart.id)}
                            disabled={sendingEmailId === cart.id}
                          >
                            {sendingEmailId === cart.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <Send className="w-4 h-4 mr-1" />
                                Send Email
                              </>
                            )}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </AdminCard>
      </main>
    </div>
  );
}
