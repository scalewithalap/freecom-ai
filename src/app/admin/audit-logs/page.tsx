"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  AlertCircle,
  ClipboardList,
  Search,
  Filter,
  User,
  Calendar,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminCard } from "@/components/admin/AdminCard";
import { useDateTime } from "@/hooks/useDateTime";

interface AuditLog {
  id: string;
  admin_email: string;
  admin_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

const ACTION_COLORS: Record<string, string> = {
  create: "bg-green-100 text-green-700",
  update: "bg-blue-100 text-blue-700",
  delete: "bg-red-100 text-red-700",
  other: "bg-gray-100 text-gray-700",
};

export default function AuditLogsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Date formatting hook
  const { formatDateTime } = useDateTime();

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

        // Fetch audit logs
        const res = await fetch("/api/admin/audit-logs");
        if (res.ok) {
          const data = await res.json();
          setLogs(data.logs || []);
        }
      } catch {
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    }

    checkAdminAndFetch();
  }, []);

  const refreshLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/audit-logs");
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter((log) => {
    if (filter !== "all" && log.target_type !== filter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        log.admin_email.toLowerCase().includes(query) ||
        log.action.toLowerCase().includes(query) ||
        log.target_type.toLowerCase().includes(query) ||
        (log.target_id && log.target_id.toLowerCase().includes(query))
      );
    }
    return true;
  });

  const targetTypes = [...new Set(logs.map((l) => l.target_type))];

  const getActionColor = (action: string) => {
    if (action.includes("create")) return ACTION_COLORS.create;
    if (action.includes("update")) return ACTION_COLORS.update;
    if (action.includes("delete")) return ACTION_COLORS.delete;
    return ACTION_COLORS.other;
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
          title="Audit Logs"
          subtitle="Track all admin actions for compliance and debugging"
        />

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by email, action, or target..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-zh-primary focus:border-transparent"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-zh-primary"
            >
              <option value="all">All Types</option>
              {targetTypes.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
            <Button variant="outline" size="sm" onClick={refreshLogs}>
              <RefreshCw className="w-4 h-4 mr-1" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <AdminCard>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Actions</p>
                <p className="text-2xl font-bold">{logs.length}</p>
              </div>
              <ClipboardList className="w-8 h-8 text-gray-400" />
            </div>
          </AdminCard>
          <AdminCard>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Unique Admins</p>
                <p className="text-2xl font-bold">
                  {new Set(logs.map((l) => l.admin_email)).size}
                </p>
              </div>
              <User className="w-8 h-8 text-gray-400" />
            </div>
          </AdminCard>
          <AdminCard>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Today&apos;s Actions</p>
                <p className="text-2xl font-bold">
                  {
                    logs.filter((l) => {
                      const today = new Date().toDateString();
                      return new Date(l.created_at).toDateString() === today;
                    }).length
                  }
                </p>
              </div>
              <Calendar className="w-8 h-8 text-gray-400" />
            </div>
          </AdminCard>
        </div>

        {/* Logs Table */}
        <AdminCard noPadding>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Date
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Admin
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Action
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Details
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    Target
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">
                    IP Address
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-500">
                      <ClipboardList className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p>No audit logs found</p>
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6 text-sm text-gray-500">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-sm font-medium">
                          {log.admin_email}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <Badge
                          className={`${getActionColor(log.action)} border-0`}
                        >
                          {log.action.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-600 max-w-xs">
                        {log.new_value ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="truncate block cursor-help">
                                {Object.entries(log.new_value)
                                  .slice(0, 2)
                                  .map(([k, v]) => (
                                    <span key={k} className="mr-2">
                                      <span className="text-gray-400">
                                        {k}:
                                      </span>{" "}
                                      {String(v).substring(0, 20)}
                                    </span>
                                  ))}
                                {Object.keys(log.new_value).length > 2 && "..."}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="max-w-md">
                              <pre className="text-xs whitespace-pre-wrap break-all">
                                {JSON.stringify(log.new_value, null, 2)}
                              </pre>
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-sm">
                          <span className="font-medium">{log.target_type}</span>
                          {log.target_id && (
                            <span className="text-gray-400 ml-1">
                              #{log.target_id.substring(0, 8)}...
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-500">
                        {log.ip_address || "—"}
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
