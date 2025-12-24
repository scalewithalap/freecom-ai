"use client";

import Link from "next/link";
import Image from "next/image";
import { User, Globe, Twitter, Linkedin } from "lucide-react";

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

interface AuthorCardProps {
  author: Author;
  variant?: "compact" | "full";
  className?: string;
}

export function AuthorCard({
  author,
  variant = "compact",
  className = "",
}: AuthorCardProps) {
  if (variant === "compact") {
    return (
      <Link
        href={`/blog/author/${author.slug}`}
        className={`flex items-center gap-3 group ${className}`}
      >
        <div className="relative w-10 h-10 rounded-full overflow-hidden bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center">
          {author.avatar_url ? (
            <Image
              src={author.avatar_url}
              alt={author.name}
              fill
              className="object-cover"
            />
          ) : (
            <User className="w-5 h-5 text-gray-400" />
          )}
        </div>
        <div>
          <span className="font-medium text-[#070707] group-hover:text-[#CB0000] transition-colors block">
            {author.name}
          </span>
          {author.bio && (
            <span className="text-sm text-gray-500 line-clamp-1">
              {author.bio}
            </span>
          )}
        </div>
      </Link>
    );
  }

  // Full variant - for author pages and detailed cards
  return (
    <div
      className={`bg-linear-to-br from-gray-50 to-white rounded-2xl p-6 border border-gray-100 ${className}`}
    >
      <div className="flex items-start gap-4">
        <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 shrink-0 flex items-center justify-center">
          {author.avatar_url ? (
            <Image
              src={author.avatar_url}
              alt={author.name}
              fill
              className="object-cover"
            />
          ) : (
            <User className="w-10 h-10 text-gray-400" />
          )}
        </div>
        <div className="flex-1">
          <h3 className="font-heading font-bold text-xl text-[#070707]">
            {author.name}
          </h3>
          {author.bio && (
            <p className="text-gray-600 mt-2 text-sm leading-relaxed">
              {author.bio}
            </p>
          )}
          <div className="flex items-center gap-3 mt-4">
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
  );
}
