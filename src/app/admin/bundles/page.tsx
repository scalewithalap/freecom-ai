"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Plus,
  Edit,
  Trash2,
  Loader2,
  AlertCircle,
  Search,
  Eye,
  EyeOff,
  Package,
  Star,
  Sparkles,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

interface Bundle {
  id: string;
  name: string;
  slug: string;
  price: number;
  image_url: string | null;
  featured: boolean;
  bestseller: boolean;
  is_subscriber_exclusive: boolean;
  is_active: boolean;
  product_count: number;
  total_value: number;
  created_at: string;
}

export default function AdminBundles() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id: string;
    name: string;
  }>({ open: false, id: "", name: "" });
  const [deleting, setDeleting] = useState(false);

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

        const bundlesRes = await fetch("/api/admin/bundles");
        if (bundlesRes.ok) {
          const data = await bundlesRes.json();
          setBundles(data.bundles || []);
        }
      } catch (error) {
        console.error("Error:", error);
        setIsAdmin(false);
      }

      setLoading(false);
    }

    checkAdminAndFetch();
  }, []);

  const openDeleteDialog = (id: string, name: string) => {
    setDeleteDialog({ open: true, id, name });
  };

  const handleDelete = async () => {
    if (!deleteDialog.id) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/bundles/${deleteDialog.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setBundles(bundles.filter((b) => b.id !== deleteDialog.id));
        setDeleteDialog({ open: false, id: "", name: "" });
      }
    } catch (error) {
      console.error("Error deleting bundle:", error);
    }
    setDeleting(false);
  };

  const handleToggleActive = async (bundle: Bundle) => {
    try {
      const res = await fetch(`/api/admin/bundles/${bundle.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...bundle, is_active: !bundle.is_active }),
      });

      if (res.ok) {
        setBundles(
          bundles.map((b) =>
            b.id === bundle.id ? { ...b, is_active: !b.is_active } : b
          )
        );
      }
    } catch (error) {
      console.error("Error toggling bundle status:", error);
    }
  };

  const filteredBundles = bundles.filter((bundle) =>
    bundle.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mx-auto mb-4" />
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
            <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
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

      <main className="ml-64 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-heading text-3xl font-bold text-[#070707]">
              Bundles
            </h1>
            <p className="text-gray-600">
              Manage product bundles and special offers
            </p>
          </div>
          <Link href="/admin/bundles/new">
            <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
              <Plus className="w-4 h-4 mr-2" />
              Create Bundle
            </Button>
          </Link>
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              type="text"
              placeholder="Search bundles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Bundles Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {filteredBundles.length === 0 ? (
            <div className="p-12 text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="font-heading font-bold text-xl text-gray-600 mb-2">
                No bundles found
              </h3>
              <p className="text-gray-500 mb-6">
                {searchQuery
                  ? "Try a different search term"
                  : "Create your first bundle to get started"}
              </p>
              {!searchQuery && (
                <Link href="/admin/bundles/new">
                  <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Bundle
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left p-4 font-medium text-gray-600">
                    Bundle
                  </th>
                  <th className="text-left p-4 font-medium text-gray-600">
                    Products
                  </th>
                  <th className="text-left p-4 font-medium text-gray-600">
                    Price
                  </th>
                  <th className="text-left p-4 font-medium text-gray-600">
                    Value
                  </th>
                  <th className="text-left p-4 font-medium text-gray-600">
                    Savings
                  </th>
                  <th className="text-left p-4 font-medium text-gray-600">
                    Status
                  </th>
                  <th className="text-right p-4 font-medium text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredBundles.map((bundle) => {
                  const savings = bundle.total_value - bundle.price;
                  const savingsPercent =
                    bundle.total_value > 0
                      ? Math.round((savings / bundle.total_value) * 100)
                      : 0;

                  return (
                    <tr key={bundle.id} className="border-b hover:bg-gray-50">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                            {bundle.image_url ? (
                              <Image
                                src={bundle.image_url}
                                alt={bundle.name}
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
                          <div>
                            <p className="font-semibold text-[#070707]">
                              {bundle.name}
                            </p>
                            <p className="text-sm text-gray-500">
                              /{bundle.slug}
                            </p>
                            <div className="flex items-center gap-1 mt-1">
                              {bundle.featured && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded text-xs font-medium">
                                  <Star className="w-3 h-3" />
                                  Featured
                                </span>
                              )}
                              {bundle.bestseller && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                                  <Sparkles className="w-3 h-3" />
                                  Bestseller
                                </span>
                              )}
                              {bundle.is_subscriber_exclusive && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                                  <Crown className="w-3 h-3" />
                                  Premium
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                          {bundle.product_count} products
                        </span>
                      </td>
                      <td className="p-4 font-semibold">
                        ${bundle.price.toFixed(2)}
                      </td>
                      <td className="p-4 text-gray-500">
                        ${bundle.total_value.toFixed(2)}
                      </td>
                      <td className="p-4">
                        <span className="text-green-600 font-medium">
                          {savingsPercent}% off
                        </span>
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => handleToggleActive(bundle)}
                          className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                            bundle.is_active
                              ? "bg-green-100 text-green-700 hover:bg-green-200"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          {bundle.is_active ? (
                            <>
                              <Eye className="w-3 h-3" /> Active
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Inactive
                            </>
                          )}
                        </button>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/admin/bundles/${bundle.id}`}>
                            <Button variant="outline" size="sm">
                              <Edit className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              openDeleteDialog(bundle.id, bundle.name)
                            }
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Bundle</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteDialog.name}&quot;?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
