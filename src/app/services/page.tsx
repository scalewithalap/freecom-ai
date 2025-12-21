import Link from "next/link";
import {
  ArrowRight,
  Check,
  Lightbulb,
  Code,
  Palette,
  BarChart3,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const services = [
  {
    icon: Lightbulb,
    title: "Product Strategy",
    description:
      "We help you validate ideas, define your MVP, and create a go-to-market strategy that actually works.",
    features: [
      "Idea validation",
      "MVP definition",
      "Market research",
      "Launch planning",
    ],
    price: "From $2,500",
  },
  {
    icon: Code,
    title: "Custom Development",
    description:
      "Need something built? We create custom digital products, from landing pages to full applications.",
    features: [
      "Landing pages",
      "Web applications",
      "Notion systems",
      "Automation workflows",
    ],
    price: "From $5,000",
  },
  {
    icon: Palette,
    title: "Design & Branding",
    description:
      "Stand out from the crowd with premium branding and design that converts.",
    features: [
      "Brand identity",
      "Website design",
      "Product mockups",
      "Social media assets",
    ],
    price: "From $3,000",
  },
  {
    icon: BarChart3,
    title: "Growth Consulting",
    description:
      "We'll audit your business and create a roadmap for sustainable, scalable growth.",
    features: [
      "Business audit",
      "Growth strategy",
      "Funnel optimization",
      "Pricing review",
    ],
    price: "From $1,500",
  },
];

export default function ServicesPage() {
  return (
    <>
      <Header />
      <main className="pt-24 pb-20">
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-gray-50 to-white py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Badge className="bg-[#6900FF]/10 text-[#6900FF] border-0 mb-6">
              Done-For-You Services
            </Badge>
            <h1 className="font-heading text-4xl md:text-5xl font-bold text-[#070707] mb-6">
              Need Help Executing?
              <br />
              <span className="text-[#CB0000]">We&apos;ve Got You.</span>
            </h1>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Sometimes you need more than resources—you need a partner. Our
              team can help you build, launch, and scale your digital business.
            </p>
          </div>
        </section>

        {/* Services Grid */}
        <section className="py-20 bg-white">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-2 gap-8">
              {services.map((service, index) => (
                <div
                  key={index}
                  className="bg-white border border-gray-100 rounded-2xl p-8 hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-start justify-between mb-6">
                    <div className="w-14 h-14 bg-gradient-to-br from-[#CB0000]/10 to-[#6900FF]/10 rounded-xl flex items-center justify-center">
                      <service.icon className="w-7 h-7 text-[#CB0000]" />
                    </div>
                    <span className="font-heading font-bold text-[#6900FF]">
                      {service.price}
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-2xl text-[#070707] mb-3">
                    {service.title}
                  </h3>
                  <p className="text-gray-600 mb-6">{service.description}</p>

                  <ul className="space-y-2 mb-6">
                    {service.features.map((feature, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2 text-sm text-gray-700"
                      >
                        <Check className="w-4 h-4 text-green-500" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <Link href="/contact">
                    <Button
                      variant="outline"
                      className="w-full border-[#070707] text-[#070707] hover:bg-[#070707] hover:text-white"
                    >
                      Get Quote
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-br from-[#0B0B0B] to-gray-900">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-white mb-6">
              Not Sure What You Need?
            </h2>
            <p className="text-white/70 text-lg mb-8 max-w-2xl mx-auto">
              Book a free 30-minute strategy call. We&apos;ll discuss your
              goals, identify bottlenecks, and create a custom plan—whether you
              work with us or not.
            </p>
            <Link href="/contact">
              <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold text-lg px-8 py-6 rounded-full">
                Book Free Strategy Call
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
