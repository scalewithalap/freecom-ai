"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Save,
  Eye,
  Upload,
  X,
  Plus,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { siteConfig } from "@/lib/site-config";

interface Author {
  id: string;
  slug: string;
  name: string;
}

interface BlogFormData {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image: string;
  category: string;
  categories: string[];
  tags: string[];
  author: string;
  author_id: string;
  is_published: boolean;
  is_featured: boolean;
  meta_title: string;
  meta_description: string;
  og_image: string;
}

const defaultFormData: BlogFormData = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  featured_image: "",
  category: "",
  categories: [],
  tags: [],
  author: siteConfig.name,
  author_id: "",
  is_published: false,
  is_featured: false,
  meta_title: "",
  meta_description: "",
  og_image: "",
};

export default function NewBlogPost() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState<BlogFormData>(defaultFormData);
  const [categories, setCategories] = useState<
    { value: string; label: string }[]
  >([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [showSeoFields, setShowSeoFields] = useState(false);

  useEffect(() => {
    async function checkAdminAndFetch() {
      try {
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();
        setIsAdmin(authData.isAdmin);

        if (authData.isAdmin) {
          // Fetch blog categories
          const catRes = await fetch("/api/admin/blog/categories");
          if (catRes.ok) {
            const catData = await catRes.json();
            const cats = (catData.categories || []).map(
              (c: { slug: string; name: string }) => ({
                value: c.slug,
                label: c.name,
              })
            );
            setCategories(cats);
          } else {
            // Fallback to product categories
            const prodCatRes = await fetch("/api/admin/categories");
            if (prodCatRes.ok) {
              const catData = await prodCatRes.json();
              const cats = (catData.categories || [])
                .filter((c: { is_active: boolean }) => c.is_active)
                .map((c: { slug: string; name: string }) => ({
                  value: c.slug,
                  label: c.name,
                }));
              setCategories(cats);
            }
          }

          // Fetch authors
          const authorRes = await fetch("/api/blog/authors");
          if (authorRes.ok) {
            const authorData = await authorRes.json();
            setAuthors(authorData.authors || []);
          }
        }
      } catch {
        setIsAdmin(false);
      }
      setLoading(false);
    }
    checkAdminAndFetch();
  }, []);

  const generateSlug = useCallback((title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }, []);

  const handleTitleChange = (title: string) => {
    setFormData((prev) => ({
      ...prev,
      title,
      slug: prev.slug || generateSlug(title),
    }));
  };

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag)) {
      setFormData((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
    }
    setTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToRemove),
    }));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const toggleCategory = (cat: string) => {
    setFormData((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
      // Also set primary category if none selected
      category: prev.categories.length === 0 ? cat : prev.category,
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append("file", file);
    formDataUpload.append("bucket", "product-images");
    formDataUpload.append("folder", "blog");

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formDataUpload,
      });

      if (res.ok) {
        const data = await res.json();
        setFormData((prev) => ({ ...prev, featured_image: data.publicUrl }));
      } else {
        const error = await res.json();
        alert(error.error || "Failed to upload image");
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (publish = false) => {
    if (!formData.title || !formData.slug) {
      alert("Title and slug are required");
      return;
    }

    setSaving(true);

    try {
      const postData = {
        ...formData,
        is_published: publish ? true : formData.is_published,
      };

      const res = await fetch("/api/admin/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(postData),
      });

      if (res.ok) {
        router.push("/admin/blog");
      } else {
        const error = await res.json();
        alert(error.error || "Failed to save post");
      }
    } catch (error) {
      console.error("Save error:", error);
      alert("Failed to save post");
    } finally {
      setSaving(false);
    }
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
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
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
        <div className="flex items-center gap-4 mb-8">
          <Link href="/admin/blog">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="font-heading text-3xl font-bold text-zh-headline">
              New Blog Post
            </h1>
            <p className="text-gray-600">Create a new article</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="font-heading font-bold text-lg mb-4">
                Post Details
              </h2>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g., How to Build a Successful MVP"
                  />
                </div>

                <div>
                  <Label htmlFor="slug">URL Slug</Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, slug: e.target.value }))
                    }
                    placeholder="how-to-build-mvp"
                    className="font-mono text-sm"
                  />
                </div>

                <div>
                  <Label htmlFor="excerpt">Excerpt</Label>
                  <Textarea
                    id="excerpt"
                    value={formData.excerpt}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        excerpt: e.target.value,
                      }))
                    }
                    placeholder="Brief summary of the post..."
                    rows={2}
                  />
                </div>

                <div>
                  <Label htmlFor="content">Content</Label>
                  <div className="mt-1">
                    <RichTextEditor
                      value={formData.content}
                      onChange={(value) =>
                        setFormData((prev) => ({ ...prev, content: value }))
                      }
                      placeholder="Write your blog post content here..."
                      minHeight={350}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Tags */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="font-heading font-bold text-lg mb-4">Tags</h2>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    placeholder="Add a tag and press Enter..."
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddTag}
                    disabled={!tagInput.trim()}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-full text-sm"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          className="text-gray-400 hover:text-red-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* SEO Fields */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <button
                type="button"
                onClick={() => setShowSeoFields(!showSeoFields)}
                className="flex items-center gap-2 font-heading font-bold text-lg w-full text-left"
              >
                <Search className="w-5 h-5" />
                SEO Settings
                <span className="text-sm font-normal text-gray-500 ml-auto">
                  {showSeoFields ? "Hide" : "Show"}
                </span>
              </button>

              {showSeoFields && (
                <div className="space-y-4 mt-4">
                  <div>
                    <Label htmlFor="meta_title">
                      Meta Title{" "}
                      <span className="text-gray-400 font-normal">
                        (defaults to post title)
                      </span>
                    </Label>
                    <Input
                      id="meta_title"
                      value={formData.meta_title}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          meta_title: e.target.value,
                        }))
                      }
                      placeholder="Custom SEO title..."
                      maxLength={60}
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      {formData.meta_title.length}/60 characters
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="meta_description">
                      Meta Description{" "}
                      <span className="text-gray-400 font-normal">
                        (defaults to excerpt)
                      </span>
                    </Label>
                    <Textarea
                      id="meta_description"
                      value={formData.meta_description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          meta_description: e.target.value,
                        }))
                      }
                      placeholder="Custom SEO description..."
                      rows={2}
                      maxLength={160}
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      {formData.meta_description.length}/160 characters
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="og_image">
                      Open Graph Image URL{" "}
                      <span className="text-gray-400 font-normal">
                        (defaults to featured image)
                      </span>
                    </Label>
                    <Input
                      id="og_image"
                      value={formData.og_image}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          og_image: e.target.value,
                        }))
                      }
                      placeholder="https://..."
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Publish */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="font-heading font-bold text-lg mb-4">Publish</h2>

              <div className="space-y-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_published}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        is_published: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span>Published</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        is_featured: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span>Featured post</span>
                </label>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={() => handleSave(false)}
                    disabled={saving}
                    variant="outline"
                    className="flex-1"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Save Draft
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={() => handleSave(true)}
                    disabled={saving}
                    className="flex-1 bg-zh-primary hover:bg-purple-600"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Eye className="w-4 h-4 mr-2" />
                        Publish
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {/* Categories */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="font-heading font-bold text-lg mb-4">
                Categories
              </h2>
              <div className="space-y-2">
                {categories.length === 0 ? (
                  <p className="text-gray-500 text-sm">No categories found</p>
                ) : (
                  categories.map((cat) => (
                    <label
                      key={cat.value}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={formData.categories.includes(cat.value)}
                        onChange={() => toggleCategory(cat.value)}
                        className="w-4 h-4 rounded border-gray-300"
                      />
                      <span>{cat.label}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* Author */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="font-heading font-bold text-lg mb-4">Author</h2>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="author_id">Select Author</Label>
                  <select
                    id="author_id"
                    value={formData.author_id}
                    onChange={(e) => {
                      const selectedAuthor = authors.find(
                        (a) => a.id === e.target.value
                      );
                      setFormData((prev) => ({
                        ...prev,
                        author_id: e.target.value,
                        author: selectedAuthor?.name || prev.author,
                      }));
                    }}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="">Use custom author name</option>
                    {authors.map((author) => (
                      <option key={author.id} value={author.id}>
                        {author.name}
                      </option>
                    ))}
                  </select>
                </div>

                {!formData.author_id && (
                  <div>
                    <Label htmlFor="author">Author Name</Label>
                    <Input
                      id="author"
                      value={formData.author}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          author: e.target.value,
                        }))
                      }
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Featured Image */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="font-heading font-bold text-lg mb-4">
                Featured Image
              </h2>

              {formData.featured_image ? (
                <div className="space-y-3">
                  <div className="relative w-full aspect-video rounded-lg overflow-hidden">
                    <Image
                      src={formData.featured_image}
                      alt="Featured"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, featured_image: "" }))
                    }
                    className="w-full text-red-500"
                  >
                    Remove Image
                  </Button>
                </div>
              ) : (
                <label className="block cursor-pointer">
                  <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center hover:border-zh-primary transition-colors">
                    {uploading ? (
                      <Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" />
                    ) : (
                      <>
                        <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                        <p className="text-sm text-gray-500">
                          Click to upload image
                        </p>
                      </>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
