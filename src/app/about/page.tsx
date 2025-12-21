import Link from "next/link";
import { ArrowRight, Target, Zap, Shield, Users } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";

export default function AboutPage() {
  const values = [
    {
      icon: Target,
      title: "Execution Over Perfection",
      description:
        "We believe in shipping fast, learning faster. Every product is designed to help you take action, not just consume information.",
    },
    {
      icon: Zap,
      title: "Systems Over Motivation",
      description:
        "Motivation fades. Systems compound. Our products are built around sustainable frameworks that work even when you don't feel like it.",
    },
    {
      icon: Shield,
      title: "Quality Over Quantity",
      description:
        "We'd rather create one product that genuinely transforms your workflow than ten products that sit unused in your downloads folder.",
    },
    {
      icon: Users,
      title: "Community Over Isolation",
      description:
        "Building alone is hard. We're creating a community of action-takers who support each other on the journey.",
    },
  ];

  return (
    <>
      <Header />
      <main className="pt-24 pb-20">
        {/* Hero Section */}
        <section className="bg-[#0B0B0B] py-20 relative overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-[#CB0000]/10 to-transparent" />
          </div>
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="font-heading text-4xl md:text-6xl font-bold text-white mb-6">
              The Zero Headache
              <br />
              <span className="text-[#CB0000]">Doctrine</span>
            </h1>
            <p className="text-xl text-white/70 max-w-2xl mx-auto">
              We exist to eliminate the gap between what you know and what you
              do. No more information overload. No more analysis paralysis. Just
              execution.
            </p>
          </div>
        </section>

        {/* Mission Section */}
        <section className="py-20 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="prose prose-lg max-w-none">
              <h2 className="font-heading text-3xl font-bold text-[#070707] mb-6">
                Our Mission
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed mb-6">
                The internet is drowning in content. Courses, ebooks, podcasts,
                newsletters—there&apos;s never been more information available
                on how to build, grow, and scale a business.
              </p>
              <p className="text-gray-600 text-lg leading-relaxed mb-6">
                And yet, most entrepreneurs are more stuck than ever. They know
                what to do. They just don&apos;t do it. The problem isn&apos;t
                knowledge—it&apos;s execution.
              </p>
              <p className="text-gray-600 text-lg leading-relaxed mb-6">
                <strong className="text-[#070707]">
                  Zero Headache exists to solve this.
                </strong>
              </p>
              <p className="text-gray-600 text-lg leading-relaxed">
                Every product we create is designed around one question:
                &ldquo;Will this help someone take action today?&rdquo; If the
                answer is no, we don&apos;t ship it.
              </p>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                What We Stand For
              </h2>
              <p className="text-gray-600 max-w-2xl mx-auto">
                These aren&apos;t just nice words on a page. They&apos;re the
                principles that guide every product we create and every decision
                we make.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {values.map((value, index) => (
                <div
                  key={index}
                  className="bg-white p-8 rounded-2xl border border-gray-100"
                >
                  <div className="w-12 h-12 bg-[#CB0000]/10 rounded-xl flex items-center justify-center mb-4">
                    <value.icon className="w-6 h-6 text-[#CB0000]" />
                  </div>
                  <h3 className="font-heading font-bold text-xl text-[#070707] mb-3">
                    {value.title}
                  </h3>
                  <p className="text-gray-600">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* The Promise */}
        <section className="py-20 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-gradient-to-br from-[#0B0B0B] to-gray-900 rounded-3xl p-8 md:p-12 text-white text-center">
              <h2 className="font-heading text-3xl font-bold mb-6">
                Our Promise to You
              </h2>
              <p className="text-white/80 text-lg mb-8 max-w-2xl mx-auto">
                Every product is battle-tested. Every template is actually used.
                Every framework has been proven in the real world.
              </p>
              <ul className="text-left space-y-4 max-w-md mx-auto mb-8">
                {[
                  "No fluff or filler content",
                  "Action-first, theory-second",
                  "Lifetime updates at no extra cost",
                  "Real support from real people",
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-5 h-5 bg-[#CB0000] rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-xs text-white">✓</span>
                    </div>
                    <span className="text-white/90">{item}</span>
                  </li>
                ))}
              </ul>
              <Link href="/shop">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold text-lg px-8 py-6 rounded-full">
                  See Our Products
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
