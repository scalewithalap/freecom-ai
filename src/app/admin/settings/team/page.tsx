"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Edit, User, Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { toast } from "sonner";

export default function TeamPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    roleId: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [membersRes, rolesRes] = await Promise.all([
        fetch("/api/admin/team"),
        fetch("/api/admin/roles"),
      ]);

      if (membersRes.ok && rolesRes.ok) {
        const membersData = await membersRes.json();
        const rolesData = await rolesRes.json();
        setMembers(membersData.members);
        setRoles(rolesData.roles);
      }
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      if (isEditing) {
        // Only updating role for now
        const res = await fetch(`/api/admin/team/${currentId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roleId: formData.roleId }),
        });
        if (res.ok) {
          toast.success("Member updated");
          fetchData();
          setIsDialogOpen(false);
        } else {
          toast.error("Update failed");
        }
      } else {
        const res = await fetch("/api/admin/team", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        if (res.ok) {
          toast.success("Member added");
          fetchData();
          setIsDialogOpen(false);
        } else {
          const d = await res.json();
          toast.error(d.error || "Failed to add member");
        }
      }
    } catch (error) {
      toast.error("Operation failed");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this team member? This will delete their account."))
      return;
    try {
      const res = await fetch(`/api/admin/team/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Member removed");
        fetchData();
      } else {
        toast.error("Remove failed");
      }
    } catch (error) {
      toast.error("Remove failed");
    }
  };

  const openAdd = () => {
    setIsEditing(false);
    setFormData({
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      roleId: "",
    });
    setIsDialogOpen(true);
  };

  const openEdit = (member: any) => {
    setIsEditing(true);
    setCurrentId(member.id);
    setFormData({
      email: member.email,
      password: "", // Can't edit password here easily
      firstName: member.first_name,
      lastName: member.last_name,
      roleId: member.role_id,
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <AdminSidebar />
      <main className="admin-main-content flex-1 p-8">
        <AdminHeader
          title="Team Management"
          subtitle="Manage your team and their access"
          actions={
            <Button onClick={openAdd} className="bg-us-primary text-white">
              <Plus className="w-4 h-4 mr-2" /> Add Member
            </Button>
          }
        />

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {isEditing ? "Edit Member Role" : "Add Team Member"}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {!isEditing && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>First Name</Label>
                      <Input
                        value={formData.firstName}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            firstName: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Last Name</Label>
                      <Input
                        value={formData.lastName}
                        onChange={(e) =>
                          setFormData({ ...formData, lastName: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input
                      type="password"
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                    />
                  </div>
                </>
              )}
              {isEditing && (
                <div className="p-2 bg-gray-50 rounded mb-2">
                  <p className="text-sm font-medium">
                    {formData.firstName} {formData.lastName}
                  </p>
                  <p className="text-xs text-gray-500">{formData.email}</p>
                </div>
              )}
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={formData.roleId}
                  onValueChange={(val) =>
                    setFormData({ ...formData, roleId: val })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleSubmit} className="bg-us-primary">
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {loading ? (
          <Loader2 className="w-8 h-8 animate-spin mx-auto mt-10" />
        ) : (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 font-medium text-gray-500">Name</th>
                  <th className="px-6 py-3 font-medium text-gray-500">Email</th>
                  <th className="px-6 py-3 font-medium text-gray-500">Role</th>
                  <th className="px-6 py-3 font-medium text-gray-500 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium">
                      {member.first_name} {member.last_name}
                    </td>
                    <td className="px-6 py-4 text-gray-500">{member.email}</td>
                    <td className="px-6 py-4">
                      <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-medium border border-blue-100">
                        {member.role?.name || "No Role"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(member)}
                      >
                        <Edit className="w-4 h-4 text-gray-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(member.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
