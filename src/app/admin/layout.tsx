import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";

// Admin emails from environment variable
const ADMIN_EMAILS =
  process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean) || [];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Server-side auth check - runs before page renders
  const { userId } = await auth();

  // If not signed in, redirect to sign-in
  if (!userId) {
    redirect("/sign-in?redirect_url=/admin");
  }

  // Get user details
  const user = await currentUser();
  const email = user?.emailAddresses[0]?.emailAddress?.toLowerCase();

  // If not an admin, redirect to homepage
  if (!email || !ADMIN_EMAILS.includes(email)) {
    redirect("/?error=access_denied");
  }

  // User is authenticated and is an admin - render children
  return <>{children}</>;
}
