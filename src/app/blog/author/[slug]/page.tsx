"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Clock,
  ArrowRight,
  Loader2,
  User,
  Globe,
} from "lucide-react";
import { Twitter, Linkedin } from "@/components/ui/brand-icons";
import Image from "next/image";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";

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
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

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
        <main className="pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <div className="glass-content-card p-12">
              <Loader2 className="w-8 h-8 animate-spin text-us-primary" />
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (notFound || !author) {
    return (
      <>
        <Header />
        <main className="pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <div className="glass-content-card p-12 text-center">
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-us-primary/10 to-purple-600/10 flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-(--us-body)/30" />
              </div>
              <h1 className="font-heading text-3xl font-bold text-us-headline mb-4">
                Author Not Found
              </h1>
              <p className="text-(--us-body)/60 mb-6">
                The author you&apos;re looking for doesn&apos;t exist.
              </p>
              <Link href="/blog">
                <Button className="bg-us-primary hover:bg-purple-600 text-white font-bold rounded-full px-8">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Blog
                </Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pb-20 glass-page-section relative">
        <HeroOrbs />
        {/* Author Header */}
        <div className="relative z-10 py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <Link
              href="/blog"
              className="inline-flex items-center text-(--us-body)/60 hover:text-us-primary mb-8 transition-colors group text-sm"
            >
              <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
              Back to Blog
            </Link>

            <motion.div
              className="glass-content-card p-8"
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.5 }}
            >
              <div className="flex flex-col md:flex-row items-start gap-8">
                {/* Avatar */}
                <div className="relative w-32 h-32 rounded-2xl overflow-hidden bg-linear-to-br from-us-primary/10 to-purple-600/10 shrink-0 flex items-center justify-center">
                  {author.avatar_url ? (
                    <Image
                      src={author.avatar_url}
                      alt={author.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <User className="w-16 h-16 text-(--us-body)/30" />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1">
                  <h1 className="font-heading text-3xl md:text-4xl font-bold text-us-headline mb-3">
                    {author.name}
                  </h1>
                  {author.bio && (
                    <p className="text-(--us-body)/70 text-lg leading-relaxed mb-4">
                      {author.bio}
                    </p>
                  )}
                  <div className="flex items-center gap-4">
                    {author.website && (
                      <a
                        href={author.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-(--us-body)/40 hover:text-us-primary transition-colors"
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
                        className="text-(--us-body)/40 hover:text-[#1DA1F2] transition-colors"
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
                        className="text-(--us-body)/40 hover:text-[#0A66C2] transition-colors"
                        title="LinkedIn"
                      >
                        <Linkedin className="w-5 h-5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Author's Posts */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="font-heading font-bold text-2xl text-us-headline mb-8">
            {posts.length} Article{posts.length !== 1 ? "s" : ""} by{" "}
            {author.name}
          </h2>

          {posts.length === 0 ? (
            <div className="glass-content-card p-12 text-center">
              <p className="text-(--us-body)/60 text-lg">
                No articles published yet.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {posts.map((post, index) => (
                <motion.div
                  key={post.slug}
                  initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                  animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                >
                  <Link
                    href={`/blog/${post.slug}`}
                    className="group block glass-content-card p-6 hover:shadow-lg transition-all duration-300"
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
                            className="text-purple-600 border-purple-600/30 text-xs"
                          >
                            {post.category || "General"}
                          </Badge>
                          <span className="text-xs text-(--us-body)/50 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {post.reading_time ||
                              calculateReadTime(post.excerpt)}{" "}
                            min read
                          </span>
                        </div>
                        <h3 className="font-heading font-semibold text-lg text-us-headline mb-2 group-hover:text-us-primary transition-colors">
                          {post.title}
                        </h3>
                        <p className="text-(--us-body)/60 text-sm line-clamp-2 mb-2">
                          {post.excerpt}
                        </p>
                        <span className="text-us-primary text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                          Read More
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
