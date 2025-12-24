"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  ArrowRight,
  Loader2,
  User,
  Globe,
  Twitter,
  Linkedin,
} from "lucide-react";
import Image from "next/image";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Author {
  id: string;
  slug: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
  website: string | null;
  twitter: string | null;
  linkedin: string | null;
}

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  featured_image: string | null;
  category: string | null;
  published_at: string;
  reading_time?: number;
}

function calculateReadTime(content: string | null): number {
  if (!content) return 3;
  const words = content.replace(/<[^>]*>/g, "").split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export default function AuthorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [author, setAuthor] = useState<Author | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function fetchAuthor() {
      try {
        const res = await fetch(`/api/blog/authors?slug=${slug}`);
        if (res.ok) {
          const data = await res.json();
          setAuthor(data.author);
          setPosts(data.posts || []);
        } else {
          setNotFound(true);
        }
      } catch (error) {
        console.error("Error fetching author:", error);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }
    fetchAuthor();
  }, [slug]);

  if (loading) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
        </main>
        <Footer />
      </>
    );
  }

  if (notFound || !author) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="font-heading text-3xl font-bold text-[#070707] mb-4">
              Author Not Found
            </h1>
            <p className="text-gray-600 mb-6">
              The author you&apos;re looking for doesn&apos;t exist.
            </p>
            <Link href="/blog">
              <Button className="bg-[#CB0000] hover:bg-[#6900FF]">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Blog
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pt-24 pb-20">
        {/* Author Header */}
        <div className="bg-linear-to-b from-gray-50 to-white py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <Link
              href="/blog"
              className="inline-flex items-center text-gray-500 hover:text-[#CB0000] mb-8 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Blog
            </Link>

            <div className="flex flex-col md:flex-row items-start gap-8">
              {/* Avatar */}
              <div className="relative w-32 h-32 rounded-2xl overflow-hidden bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 shrink-0 flex items-center justify-center">
                {author.avatar_url ? (
                  <Image
                    src={author.avatar_url}
                    alt={author.name}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <User className="w-16 h-16 text-gray-400" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1">
                <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-3">
                  {author.name}
                </h1>
                {author.bio && (
                  <p className="text-gray-600 text-lg leading-relaxed mb-4">
                    {author.bio}
                  </p>
                )}
                <div className="flex items-center gap-4">
                  {author.website && (
                    <a
                      href={author.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-400 hover:text-[#CB0000] transition-colors"
                      title="Website"
                    >
                      <Globe className="w-5 h-5" />
                    </a>
                  )}
                  {author.twitter && (
                    <a
                      href={`https://twitter.com/${author.twitter.replace("@", "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-400 hover:text-[#1DA1F2] transition-colors"
                      title="Twitter"
                    >
                      <Twitter className="w-5 h-5" />
                    </a>
                  )}
                  {author.linkedin && (
                    <a
                      href={`https://linkedin.com/in/${author.linkedin}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-400 hover:text-[#0A66C2] transition-colors"
                      title="LinkedIn"
                    >
                      <Linkedin className="w-5 h-5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Author's Posts */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="font-heading font-bold text-2xl text-[#070707] mb-8">
            {posts.length} Article{posts.length !== 1 ? "s" : ""} by{" "}
            {author.name}
          </h2>

          {posts.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">
                No articles published yet.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {posts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="group block bg-white rounded-xl border border-gray-100 p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex gap-6">
                    {post.featured_image && (
                      <div className="relative w-32 h-24 rounded-lg overflow-hidden shrink-0 hidden sm:block">
                        <Image
                          src={post.featured_image}
                          alt={post.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge
                          variant="outline"
                          className="text-[#6900FF] border-[#6900FF]/30 text-xs"
                        >
                          {post.category || "General"}
                        </Badge>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {post.reading_time ||
                            calculateReadTime(post.excerpt)}{" "}
                          min read
                        </span>
                      </div>
                      <h3 className="font-heading font-semibold text-lg text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors">
                        {post.title}
                      </h3>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-2">
                        {post.excerpt}
                      </p>
                      <span className="text-[#CB0000] text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                        Read More
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
