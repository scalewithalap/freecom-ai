"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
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
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  Plus,
  Save,
  GripVertical,
  Trash2,
  Mail,
  Clock,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { toast } from "sonner";
import { nanoid } from "nanoid";

// Sortable Item Component
function SortableStep({ id, step, index, onUpdate, onDelete }: any) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group mb-4">
      <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center border border-gray-300 z-10 text-xs font-bold text-gray-500">
        {index + 1}
      </div>
      <Card className="ml-4 border-l-4 border-l-us-primary">
        <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <button
              {...attributes}
              {...listeners}
              className="cursor-grab hover:text-us-primary"
            >
              <GripVertical className="w-5 h-5 text-gray-400" />
            </button>
            <span className="font-semibold text-sm">
              {step.step_name || `Step ${index + 1}`}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(id)}
            className="h-8 w-8 text-red-500 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="p-4 pt-2 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">Subject</Label>
              <Input
                value={step.subject}
                onChange={(e) =>
                  onUpdate(id, { ...step, subject: e.target.value })
                }
                className="h-8"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Delay (Days)</Label>
              <Input
                type="number"
                value={step.delay_days}
                onChange={(e) =>
                  onUpdate(id, {
                    ...step,
                    delay_days: parseInt(e.target.value) || 0,
                  })
                }
                className="h-8"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Email Content (HTML)</Label>
            <Textarea
              value={step.html_content}
              onChange={(e) =>
                onUpdate(id, { ...step, html_content: e.target.value })
              }
              className="h-20 text-xs font-mono"
            />
          </div>
        </CardContent>
      </Card>
      {/* Connector Line */}
      <div className="absolute -left-[1px] top-full h-4 w-0.5 bg-gray-300" />
    </div>
  );
}

export default function WorkflowBuilderPage() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [campaign, setCampaign] = useState<any>(null);
  const [steps, setSteps] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchWorkflow();
  }, []);

  const fetchWorkflow = async () => {
    try {
      const res = await fetch(`/api/admin/email/workflows/${id}`);
      const data = await res.json();
      if (res.ok) {
        setCampaign(data.campaign);
        setSteps(data.steps.map((s: any) => ({ ...s, id: s.id || nanoid() })));
      }
    } catch (error) {
      toast.error("Failed to load workflow");
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      setSteps((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over?.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleAddStep = () => {
    const newStep = {
      id: nanoid(),
      step_name: "New Email",
      subject: "Subject Line",
      delay_days: 1,
      html_content: "<p>Hello {{first_name}},</p>",
    };
    setSteps([...steps, newStep]);
  };

  const handleUpdateStep = (stepId: string, newData: any) => {
    setSteps(steps.map((s) => (s.id === stepId ? newData : s)));
  };

  const handleDeleteStep = (stepId: string) => {
    setSteps(steps.filter((s) => s.id !== stepId));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/email/workflows/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ steps }),
      });
      if (res.ok) {
        toast.success("Workflow saved successfully");
      } else {
        toast.error("Failed to save");
      }
    } catch (error) {
      toast.error("Error saving workflow");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <AdminSidebar />
      <main className="admin-main-content flex-1 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {campaign?.name}
              </h1>
              <p className="text-gray-500 text-sm">Visual Workflow Builder</p>
            </div>
          </div>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-us-primary hover:bg-us-secondary text-white"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Workflow
          </Button>
        </div>

        {/* Builder Canvas */}
        <div className="max-w-2xl mx-auto">
          {/* Trigger Node */}
          <div className="flex justify-center mb-8 relative">
            <div className="bg-blue-50 border border-blue-200 text-blue-700 px-6 py-3 rounded-full font-semibold shadow-xs flex items-center gap-2 z-10">
              <Clock className="w-4 h-4" />
              Trigger: {campaign?.trigger_type.replace("_", " ").toUpperCase()}
            </div>
            {/* Connector */}
            <div className="absolute top-full left-1/2 -translate-x-1/2 h-8 w-0.5 bg-gray-300" />
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={steps.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="pl-8 border-l-2 border-gray-100 ml-[50%] -translate-x-[1px]">
                <div className="-ml-8 translate-x-[1px]">
                  {steps.map((step, index) => (
                    <SortableStep
                      key={step.id}
                      id={step.id}
                      step={step}
                      index={index}
                      onUpdate={handleUpdateStep}
                      onDelete={handleDeleteStep}
                    />
                  ))}
                </div>
              </div>
            </SortableContext>
          </DndContext>

          {/* Add Step Button */}
          <div className="flex justify-center mt-4">
            <Button
              variant="outline"
              onClick={handleAddStep}
              className="rounded-full border-dashed border-2"
            >
              <Plus className="w-4 h-4 mr-2" /> Add Email Step
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
