"use client";

import { ReactNode } from "react";

interface AdminCardProps {
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function AdminCard({
  children,
  className = "",
  noPadding = false,
}: AdminCardProps) {
  return (
    <div
      className={`bg-white rounded-2xl shadow-sm border border-gray-100 ${
        noPadding ? "" : "p-6"
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface AdminCardHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function AdminCardHeader({
  title,
  subtitle,
  action,
}: AdminCardHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h2 className="font-heading font-bold text-lg text-zh-headline">
          {title}
        </h2>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
