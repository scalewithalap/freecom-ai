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

interface WinBackEmailProps {
  recipientName?: string;
  daysSinceCancel: number;
  previousPlan?: string;
  specialOffer?: {
    discountPercent: number;
    discountCode: string;
    expiresIn: string;
  };
  featuredProducts?: {
    name: string;
    price: number;
    url: string;
  }[];
}

export function WinBackEmail({
  recipientName,
  daysSinceCancel,
  previousPlan,
  specialOffer,
  featuredProducts = [],
}: WinBackEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        We'd love to have you back! Here's a special offer just for you 💝
      </Preview>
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
            <Heading style={heading}>
              {recipientName
                ? `${recipientName}, we'd love to have you back!`
                : "We'd love to have you back!"}
            </Heading>

            <Text style={paragraph}>
              It's been {daysSinceCancel} days since you left us
              {previousPlan ? ` (${previousPlan} plan)` : ""}, and we've been
              making some exciting improvements that we think you'll love.
            </Text>

            <Text style={paragraph}>
              We've added new features, improved performance, and listened to
              feedback from members like you to make Zero Headache even better.
            </Text>

            {/* Special Offer */}
            {specialOffer && (
              <Section style={offerSection}>
                <Text style={offerTitle}>
                  🎁 Welcome Back Offer: {specialOffer.discountPercent}% OFF
                </Text>
                <Text style={offerDescription}>
                  Use code{" "}
                  <strong style={codeStyle}>{specialOffer.discountCode}</strong>{" "}
                  to get {specialOffer.discountPercent}% off your first month
                  back.
                </Text>
                <Text style={offerExpiry}>
                  ⏰ Expires in {specialOffer.expiresIn}
                </Text>
                <Button
                  href="https://zeroheadache.co/subscribe"
                  style={ctaButton}
                >
                  Reactivate My Account
                </Button>
              </Section>
            )}

            {/* What's New */}
            <Section style={whatsNewSection}>
              <Heading as="h2" style={subheading}>
                What's New Since You Left
              </Heading>
              <ul style={featureList}>
                <li style={featureItem}>
                  ✨ New exclusive products added monthly
                </li>
                <li style={featureItem}>🚀 Improved download speeds</li>
                <li style={featureItem}>📱 Better mobile experience</li>
                <li style={featureItem}>💰 Enhanced subscriber discounts</li>
              </ul>
            </Section>

            {/* Featured Products */}
            {featuredProducts.length > 0 && (
              <Section style={productsSection}>
                <Text style={sectionTitle}>New Products You've Missed:</Text>
                {featuredProducts.slice(0, 3).map((product, index) => (
                  <Section key={index} style={productCard}>
                    <Text style={productName}>{product.name}</Text>
                    <Text style={productPrice}>${product.price}</Text>
                    <Button href={product.url} style={productButton}>
                      View Product
                    </Button>
                  </Section>
                ))}
              </Section>
            )}

            {/* No Offer CTA */}
            {!specialOffer && (
              <Section style={ctaSection}>
                <Button
                  href="https://zeroheadache.co/subscribe"
                  style={ctaButton}
                >
                  Come Back & Explore
                </Button>
              </Section>
            )}

            <Text style={closingText}>
              We miss having you as part of our community. If there's anything
              we can do to improve your experience, just reply to this email.
            </Text>

            <Text style={signatureText}>— The Zero Headache Team</Text>
          </Section>

          <Hr style={divider} />

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              You're receiving this because you were previously a subscriber at
              Zero Headache.
            </Text>
            <Text style={footerLinks}>
              <a href="https://zeroheadache.co/unsubscribe" style={link}>
                Unsubscribe from these emails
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

const heading = {
  fontSize: "24px",
  fontWeight: "bold",
  color: "#070707",
  marginBottom: "16px",
  textAlign: "center" as const,
};

const subheading = {
  fontSize: "18px",
  fontWeight: "bold",
  color: "#070707",
  marginBottom: "12px",
};

const paragraph = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: "#333333",
  marginBottom: "16px",
};

const offerSection = {
  backgroundColor: "#FEF3C7",
  borderRadius: "12px",
  padding: "24px",
  margin: "24px 0",
  textAlign: "center" as const,
  border: "2px dashed #F59E0B",
};

const offerTitle = {
  fontSize: "22px",
  fontWeight: "bold",
  color: "#92400E",
  marginBottom: "12px",
};

const offerDescription = {
  fontSize: "16px",
  color: "#78350F",
  marginBottom: "8px",
};

const codeStyle = {
  backgroundColor: "#FDE68A",
  padding: "4px 12px",
  borderRadius: "4px",
  fontSize: "18px",
  letterSpacing: "1px",
};

const offerExpiry = {
  fontSize: "14px",
  color: "#B45309",
  marginBottom: "16px",
};

const whatsNewSection = {
  backgroundColor: "#F8FAFC",
  borderRadius: "8px",
  padding: "20px",
  margin: "24px 0",
};

const featureList = {
  listStyle: "none",
  padding: 0,
  margin: 0,
};

const featureItem = {
  fontSize: "15px",
  color: "#334155",
  padding: "8px 0",
  borderBottom: "1px solid #E2E8F0",
};

const productsSection = {
  marginTop: "32px",
};

const sectionTitle = {
  fontSize: "18px",
  fontWeight: "bold",
  color: "#070707",
  marginBottom: "16px",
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

const productPrice = {
  fontSize: "18px",
  color: "#CB0000",
  fontWeight: "bold",
  marginBottom: "12px",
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

const closingText = {
  fontSize: "14px",
  color: "#666666",
  marginTop: "32px",
  textAlign: "center" as const,
};

const signatureText = {
  fontSize: "14px",
  color: "#333333",
  fontWeight: "500",
  marginTop: "16px",
  textAlign: "center" as const,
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

export default WinBackEmail;
