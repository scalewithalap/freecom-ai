import Link from "next/link";
import { SignUp } from "@clerk/nextjs";

export default function SignupPage() {
  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center p-4 overflow-hidden bg-[#f8fafc]">
      {/* Animated Gradient Orbs Background */}
      <div className="orbs-container fixed inset-0 z-0 select-none">
        <div className="gradient-orb orb-xl gradient-orb-lavender orb-top-right animate-orb-drift-slow opacity-60" />
        <div className="gradient-orb orb-lg gradient-orb-peach orb-bottom-left animate-orb-drift opacity-60" />
        <div className="gradient-orb orb-md gradient-orb-sky orb-center-left animate-orb-drift-fast opacity-50" />
        <div className="glass-surface absolute inset-0 bg-white/40 backdrop-blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-md animate-scale-in">
        {/* Logo */}
        <Link
          href="/"
          className="block text-center mb-8 hover:scale-105 transition-transform duration-300"
        >
          <span className="font-heading text-3xl font-black tracking-tight">
            <span className="text-zh-primary drop-shadow-sm">ZERO</span>
            <span className="text-zh-headline drop-shadow-sm"> HEADACHE</span>
          </span>
        </Link>

        {/* Glass Card Container */}
        <div className="glass-card-strong p-8 md:p-10 rounded-3xl">
          <div className="text-center mb-8">
            <h1 className="font-heading text-3xl font-bold bg-linear-to-br from-zh-headline to-gray-600 bg-clip-text text-transparent mb-3">
              Join the Elite.
            </h1>
            <p className="text-gray-600 font-medium">
              Start building your legacy today.
            </p>
          </div>

          <div className="flex justify-center">
            <SignUp
              appearance={{
                elements: {
                  rootBox: "w-full",
                  card: "shadow-none bg-transparent p-0",
                  headerTitle: "hidden",
                  headerSubtitle: "hidden",
                  formButtonPrimary:
                    "btn-primary w-full !bg-zh-primary hover:!bg-zh-primary-hover !shadow-lg hover:!shadow-xl !transition-all !duration-300 !text-base !font-bold !py-3 !rounded-xl",
                  formFieldInput:
                    "glass-surface !bg-white/50 !border-gray-200 focus:!border-zh-primary focus:!ring-zh-primary !rounded-xl !py-3 !text-base transition-all duration-300 hover:!bg-white/80",
                  formFieldLabel:
                    "!text-zh-headline !font-bold !text-sm !mb-1.5",
                  footerActionLink:
                    "text-zh-primary hover:text-zh-primary-hover font-bold transition-colors",
                  socialButtonsBlockButton:
                    "glass-surface !bg-white/60 hover:!bg-white !border-gray-200 !text-zh-headline !font-semibold !rounded-xl !h-12 border transition-all duration-300 hover:!shadow-md hover:!border-gray-300",
                  dividerLine: "bg-gray-200",
                  dividerText: "text-gray-400 font-medium bg-transparent",
                  formFieldAction:
                    "text-zh-primary hover:text-zh-primary-hover font-bold transition-colors",
                  identityPreviewText: "text-zh-headline font-semibold",
                  identityPreviewEditButton:
                    "text-zh-primary hover:text-zh-primary-hover font-bold",
                },
                variables: {
                  colorPrimary: "#CB0000",
                  colorText: "#070707",
                  fontFamily: "Manrope, sans-serif",
                  borderRadius: "0.75rem",
                },
              }}
              routing="path"
              path="/signup"
              signInUrl="/login"
            />
          </div>
        </div>

        <div
          className="mt-8 text-center animate-fade-in"
          style={{ animationDelay: "0.2s" }}
        >
          <p className="text-sm text-gray-500 font-medium">
            Join 10,000+ founders at{" "}
            <span className="text-zh-primary font-bold">Zero Headache</span>
          </p>
        </div>
      </div>
    </div>
  );
}
