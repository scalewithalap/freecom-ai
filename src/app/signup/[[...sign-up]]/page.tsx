import Link from "next/link";
import { SignUp } from "@clerk/nextjs";

export default function SignupPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Logo */}
        <Link href="/" className="block text-center mb-8">
          <span className="font-heading text-2xl font-black">
            <span className="text-zh-primary">ZERO</span>
            <span className="text-zh-headline"> HEADACHE</span>
          </span>
        </Link>

        <h1 className="text-center font-heading text-3xl font-bold text-zh-headline">
          Create Your Account
        </h1>
        <p className="mt-2 text-center text-gray-600">
          Get access to your purchases and exclusive content
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md flex justify-center">
        <SignUp
          appearance={{
            elements: {
              formButtonPrimary:
                "bg-zh-primary hover:bg-purple-600 text-white font-bold transition-colors",
              card: "shadow-xl rounded-2xl",
              headerTitle: "hidden",
              headerSubtitle: "hidden",
              socialButtonsBlockButton: "border-gray-200 hover:bg-gray-50",
              formFieldInput:
                "border-gray-200 focus:border-zh-primary focus:ring-zh-primary",
              footerActionLink: "text-zh-primary hover:text-purple-600",
            },
            variables: {
              colorPrimary: "#CB0000",
              colorText: "#070707",
              fontFamily: "Manrope, sans-serif",
            },
          }}
          routing="path"
          path="/signup"
          signInUrl="/login"
        />
      </div>
    </div>
  );
}
