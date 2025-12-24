/* eslint-disable react/no-unescaped-entities */
import * as React from "react";
import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Heading,
  Text,
  Button,
  Hr,
  Img,
  Preview,
} from "@react-email/components";

interface SegmentedNewsletterEmailProps {
  recipientName?: string;
  segment: "vip" | "repeat" | "new" | "at-risk" | "general";
  headline: string;
  introText: string;
  featuredContent: {
    title: string;
    description: string;
    url: string;
    image?: string;
  }[];
  productRecommendations?: {
    name: string;
    price: number;
    originalPrice?: number;
    url: string;
    image?: string;
  }[];
  specialMessage?: {
    title: string;
    content: string;
    ctaText?: string;
    ctaUrl?: string;
  };
  discountCode?: string;
  discountPercent?: number;
}

export function SegmentedNewsletterEmail({
  recipientName,
  segment,
  headline,
  introText,
  featuredContent,
  productRecommendations = [],
  specialMessage,
  discountCode,
  discountPercent,
}: SegmentedNewsletterEmailProps) {
  // Segment-specific styling
  const segmentColors = {
    vip: { accent: "#9333EA", bg: "#FAF5FF", badge: "VIP Member" },
    repeat: { accent: "#0891B2", bg: "#ECFEFF", badge: "Valued Customer" },
    new: { accent: "#16A34A", bg: "#F0FDF4", badge: "Welcome!" },
    "at-risk": { accent: "#EA580C", bg: "#FFF7ED", badge: null },
    general: { accent: "#CB0000", bg: "#FEF2F2", badge: null },
  };

  const colors = segmentColors[segment] || segmentColors.general;

  return (
    <Html>
      <Head />
      <Preview>{headline}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Img
              src="https://zeroheadache.co/logo.png"
              alt="Zero Headache"
              width="150"
              height="40"
              style={logo}
            />
          </Section>

          {/* Main Content */}
          <Section style={mainContent}>
            {/* Segment Badge */}
            {colors.badge && (
              <Section
                style={{ textAlign: "center" as const, marginBottom: "16px" }}
              >
                <span
                  style={{
                    ...segmentBadge,
                    backgroundColor: colors.accent,
                  }}
                >
                  {colors.badge}
                </span>
              </Section>
            )}

            {/* Personalized Greeting */}
            <Heading style={heading}>
              {recipientName ? `Hey ${recipientName}!` : "Hey there!"}
            </Heading>

            <Heading as="h2" style={subheading}>
              {headline}
            </Heading>

            <Text style={paragraph}>{introText}</Text>

            {/* VIP-only discount section */}
            {segment === "vip" && discountCode && discountPercent && (
              <Section
                style={{ ...discountSection, backgroundColor: colors.bg }}
              >
                <Text style={{ ...discountTitle, color: colors.accent }}>
                  🌟 VIP Exclusive: {discountPercent}% OFF
                </Text>
                <Text style={discountDescription}>
                  Your exclusive VIP code:{" "}
                  <strong style={codeStyle}>{discountCode}</strong>
                </Text>
              </Section>
            )}

            {/* Special Message for segment */}
            {specialMessage && (
              <Section
                style={{
                  ...messageSection,
                  backgroundColor: colors.bg,
                  borderLeft: `4px solid ${colors.accent}`,
                }}
              >
                <Text style={{ ...messageTitle, color: colors.accent }}>
                  {specialMessage.title}
                </Text>
                <Text style={messageContent}>{specialMessage.content}</Text>
                {specialMessage.ctaUrl && specialMessage.ctaText && (
                  <Button
                    href={specialMessage.ctaUrl}
                    style={{ ...smallButton, backgroundColor: colors.accent }}
                  >
                    {specialMessage.ctaText}
                  </Button>
                )}
              </Section>
            )}

            {/* Featured Content */}
            {featuredContent.length > 0 && (
              <Section style={contentSection}>
                <Text style={sectionTitle}>📚 This Week's Highlights</Text>
                {featuredContent.map((item, index) => (
                  <Section key={index} style={contentCard}>
                    <Text style={contentTitle}>{item.title}</Text>
                    <Text style={contentDescription}>{item.description}</Text>
                    <Button href={item.url} style={contentButton}>
                      Read More →
                    </Button>
                  </Section>
                ))}
              </Section>
            )}

            {/* Product Recommendations */}
            {productRecommendations.length > 0 && (
              <Section style={productsSection}>
                <Text style={sectionTitle}>
                  {segment === "vip"
                    ? "🎁 Curated Just For VIPs"
                    : segment === "new"
                      ? "🚀 Popular Picks to Get Started"
                      : "💡 You Might Like These"}
                </Text>
                {productRecommendations.slice(0, 3).map((product, index) => (
                  <Section key={index} style={productCard}>
                    <Text style={productName}>{product.name}</Text>
                    <Section style={priceRow}>
                      <Text style={productPrice}>${product.price}</Text>
                      {product.originalPrice && (
                        <Text style={originalPrice}>
                          ${product.originalPrice}
                        </Text>
                      )}
                    </Section>
                    <Button href={product.url} style={productButton}>
                      View Product
                    </Button>
                  </Section>
                ))}
              </Section>
            )}

            {/* Main CTA */}
            <Section style={ctaSection}>
              <Button href="https://zeroheadache.co/shop" style={ctaButton}>
                Explore All Products
              </Button>
            </Section>

            {/* At-risk segment special message */}
            {segment === "at-risk" && (
              <Section style={reengageSection}>
                <Text style={reengageText}>
                  We noticed it's been a while since your last visit. We've been
                  adding tons of new content! 👋
                </Text>
              </Section>
            )}
          </Section>

          <Hr style={divider} />

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              Zero Headache | Eliminating Creative Blocks
            </Text>
            <Text style={footerLinks}>
              <a href="https://zeroheadache.co/account" style={link}>
                Manage Preferences
              </a>
              {" | "}
              <a href="https://zeroheadache.co/unsubscribe" style={link}>
                Unsubscribe
              </a>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// Styles
const main = {
  backgroundColor: "#f6f6f6",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
};

const container = {
  margin: "0 auto",
  padding: "40px 20px",
  maxWidth: "600px",
};

const header = {
  textAlign: "center" as const,
  padding: "20px 0",
};

const logo = {
  margin: "0 auto",
};

const mainContent = {
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  padding: "40px",
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
};

const segmentBadge = {
  display: "inline-block",
  color: "#ffffff",
  fontSize: "12px",
  fontWeight: "bold",
  padding: "6px 16px",
  borderRadius: "20px",
  textTransform: "uppercase" as const,
  letterSpacing: "0.5px",
};

const heading = {
  fontSize: "20px",
  fontWeight: "500",
  color: "#666666",
  marginBottom: "8px",
  textAlign: "center" as const,
};

const subheading = {
  fontSize: "26px",
  fontWeight: "bold",
  color: "#070707",
  marginBottom: "16px",
  textAlign: "center" as const,
};

const paragraph = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: "#333333",
  textAlign: "center" as const,
};

const discountSection = {
  borderRadius: "8px",
  padding: "20px",
  margin: "24px 0",
  textAlign: "center" as const,
};

const discountTitle = {
  fontSize: "18px",
  fontWeight: "bold",
  marginBottom: "8px",
};

const discountDescription = {
  fontSize: "14px",
  color: "#333333",
};

const codeStyle = {
  backgroundColor: "#E9D5FF",
  padding: "4px 12px",
  borderRadius: "4px",
  fontSize: "16px",
  letterSpacing: "1px",
};

const messageSection = {
  borderRadius: "8px",
  padding: "20px",
  margin: "24px 0",
};

const messageTitle = {
  fontSize: "16px",
  fontWeight: "bold",
  marginBottom: "8px",
};

const messageContent = {
  fontSize: "14px",
  color: "#333333",
  lineHeight: "1.5",
};

const smallButton = {
  color: "#ffffff",
  fontSize: "12px",
  padding: "8px 16px",
  borderRadius: "4px",
  textDecoration: "none",
  marginTop: "12px",
};

const contentSection = {
  marginTop: "32px",
};

const sectionTitle = {
  fontSize: "18px",
  fontWeight: "bold",
  color: "#070707",
  marginBottom: "16px",
};

const contentCard = {
  backgroundColor: "#F8FAFC",
  borderRadius: "8px",
  padding: "16px",
  marginBottom: "12px",
};

const contentTitle = {
  fontSize: "16px",
  fontWeight: "bold",
  color: "#070707",
  marginBottom: "4px",
};

const contentDescription = {
  fontSize: "14px",
  color: "#666666",
  marginBottom: "12px",
  lineHeight: "1.5",
};

const contentButton = {
  backgroundColor: "transparent",
  color: "#CB0000",
  fontSize: "14px",
  fontWeight: "500",
  padding: "0",
  textDecoration: "none",
};

const productsSection = {
  marginTop: "32px",
};

const productCard = {
  backgroundColor: "#f9f9f9",
  borderRadius: "8px",
  padding: "16px",
  marginBottom: "12px",
};

const productName = {
  fontSize: "16px",
  fontWeight: "bold",
  color: "#070707",
  marginBottom: "4px",
};

const priceRow = {
  marginBottom: "12px",
};

const productPrice = {
  fontSize: "18px",
  color: "#CB0000",
  fontWeight: "bold",
  display: "inline",
};

const originalPrice = {
  fontSize: "14px",
  color: "#999999",
  textDecoration: "line-through",
  marginLeft: "8px",
  display: "inline",
};

const productButton = {
  backgroundColor: "#070707",
  color: "#ffffff",
  fontSize: "14px",
  padding: "10px 20px",
  borderRadius: "4px",
  textDecoration: "none",
};

const ctaSection = {
  textAlign: "center" as const,
  marginTop: "32px",
};

const ctaButton = {
  backgroundColor: "#CB0000",
  color: "#ffffff",
  fontSize: "16px",
  fontWeight: "bold",
  padding: "14px 32px",
  borderRadius: "8px",
  textDecoration: "none",
};

const reengageSection = {
  backgroundColor: "#FFF7ED",
  borderRadius: "8px",
  padding: "16px",
  marginTop: "24px",
  textAlign: "center" as const,
};

const reengageText = {
  fontSize: "14px",
  color: "#C2410C",
  margin: 0,
};

const divider = {
  borderColor: "#e6e6e6",
  margin: "32px 0",
};

const footer = {
  textAlign: "center" as const,
};

const footerText = {
  fontSize: "12px",
  color: "#999999",
  marginBottom: "8px",
};

const footerLinks = {
  fontSize: "12px",
  color: "#999999",
};

const link = {
  color: "#CB0000",
  textDecoration: "underline",
};

export default SegmentedNewsletterEmail;
