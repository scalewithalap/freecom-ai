import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import Image from "next/image";
import { siteConfig } from "@/lib/site-config";

export default function SignupPage() {
  return (
    <div className="flex min-h-screen w-full bg-white">
      {/* LEFT COLUMN - FORM */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#050505] overflow-hidden items-center justify-center">
        {/* Ambient Gradients - Deep Red & Purple */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-us-primary/20 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/4" />

        {/* Abstract Geometric Overlay */}
        <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-10" />

        {/* Glass Container & Illustration */}
        <div className="relative z-10 w-full max-w-xl animate-fade-in flex flex-col items-center">
          {/* Brand Copy */}
          <div className="text-center">
            <h2 className="text-3xl font-bold text-white leading-tight">
              Stop Worrying & Start Building.
            </h2>
            <p className="text-gray-400 text-lg mx-auto leading-relaxed">
              Join 5000+ founders & entrepreneurs who chose clarity over chaos.
            </p>
          </div>

          {/* 3D Illustration Container - Glassmorphism */}
          <div className="relative w-full aspect-square mt-3 group">
            <div className="absolute inset-0 bg-linear-to-br from-us-primary to-purple-600 opacity-20 blur-2xl rounded-full group-hover:opacity-30 transition-opacity duration-700" />
            <div className="relative w-full h-full glass-card-strong rounded-3xl overflow-hidden shadow-2xl p-1">
              {/* Inner Image Container */}
              <div className="w-full h-full relative rounded-2xl overflow-hidden bg-black/40">
                <Image
                  src="/images/brand_3d_illustration.png"
                  alt={`${siteConfig.name} Visionary`}
                  fill
                  priority
                  className="object-cover hover:scale-105 transition-transform duration-700 ease-out"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN - BRAND VISUAL */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center px-6 sm:px-12 xl:px-24 bg-white relative z-10">
        <div className="w-full max-w-[560px] justify-center flex flex-col items-center">
          {/* Logo */}
          <Link href="/" className="inline-block mb-5">
            <Image
              src="/logo.png"
              alt={siteConfig.name}
              width={250}
              height={0}
              className="w-40"
            />
          </Link>

          {/* Clerk Form */}
          <SignUp
            appearance={{
              layout: {
                shimmer: true,
                socialButtonsPlacement: "bottom",
                socialButtonsVariant: "blockButton",
              },
              variables: {
                colorPrimary: "var(--us-primary)",
                colorText: "#070707",
                fontFamily: "var(--font-body), sans-serif",
                borderRadius: "0.5rem",
              },
            }}
            routing="path"
            path="/signup"
            signInUrl="/login"
          />

          <div className="mt-6 text-center">
            <p className="text-base text-gray-500">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-us-primary hover:text-us-secondary font-bold transition-colors"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
