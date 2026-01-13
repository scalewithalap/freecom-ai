"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Mail, Clock, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const router = useRouter();

  // New workflow form state
  const [newWorkflow, setNewWorkflow] = useState({
    name: "",
    description: "",
    trigger_type: "new_subscriber",
  });

  useEffect(() => {
    fetchWorkflows();
  }, []);

  const fetchWorkflows = async () => {
    try {
      const res = await fetch("/api/admin/email/workflows");
      const data = await res.json();
      if (res.ok) {
        setWorkflows(data.workflows || []);
      }
    } catch (error) {
      console.error("Failed to fetch workflows", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newWorkflow.name) return;
    setIsCreating(true);
    try {
      const res = await fetch("/api/admin/email/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newWorkflow),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Workflow created");
        router.push(`/admin/email/workflows/${data.workflow.id}`);
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error("Failed to create workflow");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <AdminSidebar />
      <main className="admin-main-content flex-1 p-8">
        <AdminHeader
          title="Email Workflows"
          subtitle="Automate your marketing with drip campaigns"
          actions={
            <Dialog>
              <DialogTrigger asChild>
                <Button className="bg-us-primary hover:bg-us-secondary text-white">
                  <Plus className="w-4 h-4 mr-2" />
                  New Workflow
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Workflow</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      value={newWorkflow.name}
                      onChange={(e) =>
                        setNewWorkflow({ ...newWorkflow, name: e.target.value })
                      }
                      placeholder="e.g. Welcome Series"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="desc">Description</Label>
                    <Input
                      id="desc"
                      value={newWorkflow.description}
                      onChange={(e) =>
                        setNewWorkflow({
                          ...newWorkflow,
                          description: e.target.value,
                        })
                      }
                      placeholder="Sent to new users..."
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="trigger">Trigger</Label>
                    <Select
                      value={newWorkflow.trigger_type}
                      onValueChange={(val) =>
                        setNewWorkflow({ ...newWorkflow, trigger_type: val })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new_subscriber">
                          New Subscriber
                        </SelectItem>
                        <SelectItem value="post_purchase">
                          Post Purchase
                        </SelectItem>
                        <SelectItem value="custom">Custom Event</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={handleCreate}
                    disabled={isCreating}
                    className="bg-us-primary"
                  >
                    {isCreating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Create"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          }
        />

        {loading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workflows.map((workflow) => (
              <Link
                key={workflow.id}
                href={`/admin/email/workflows/${workflow.id}`}
                className="block"
              >
                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                      <Mail className="w-5 h-5" />
                    </div>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${workflow.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}
                    >
                      {workflow.is_active ? "Active" : "Draft"}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg mb-1 group-hover:text-us-primary transition-colors">
                    {workflow.name}
                  </h3>
                  <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                    {workflow.description}
                  </p>

                  <div className="flex items-center text-xs text-gray-400 gap-4 pt-4 border-t border-gray-50">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {workflow.trigger_type.replace("_", " ")}
                    </div>
                    <div className="flex items-center gap-1 ml-auto group-hover:translate-x-1 transition-transform">
                      Configure <ArrowRight className="w-3 h-3" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
            {workflows.length === 0 && (
              <div className="col-span-full text-center py-12 text-gray-500 bg-white rounded-xl border border-dashed border-gray-200">
                No workflows created yet.
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
