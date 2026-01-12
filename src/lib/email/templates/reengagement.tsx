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
import { siteConfig } from "@/lib/site-config";

interface ReengagementEmailProps {
  recipientName?: string;
  daysSinceLastPurchase: number;
  featuredProducts: {
    name: string;
    price: number;
    url: string;
    image?: string;
  }[];
  discountCode?: string;
  discountPercent?: number;
}

const baseUrl = siteConfig.url;

export function ReengagementEmail({
  recipientName,
  daysSinceLastPurchase,
  featuredProducts,
  discountCode,
  discountPercent,
}: ReengagementEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>We miss you! Here's something special just for you 🎁</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Img
              src={siteConfig.assets.logo}
              alt={siteConfig.name}
              width="150"
              height="40"
              style={logo}
            />
          </Section>

          {/* Main Content */}
          <Section style={mainContent}>
            <Heading style={heading}>
              {recipientName
                ? `Hey ${recipientName}, we miss you!`
                : "We miss you!"}
            </Heading>

            <Text style={paragraph}>
              It's been {daysSinceLastPurchase} days since your last visit.
              We've got some exciting new products we think you'll love!
            </Text>

            {discountCode && discountPercent && (
              <Section style={discountSection}>
                <Text style={discountTitle}>
                  🎁 Welcome back with {discountPercent}% OFF
                </Text>
                <Text style={discountCodeStyle}>
                  Use code: <strong>{discountCode}</strong>
                </Text>
              </Section>
            )}

            {/* Featured Products */}
            {featuredProducts.length > 0 && (
              <Section style={productsSection}>
                <Text style={sectionTitle}>You might like these:</Text>
                {featuredProducts.map((product, index) => (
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

            <Section style={ctaSection}>
              <Button href={`${baseUrl}/shop`} style={ctaButton}>
                Browse All Products
              </Button>
            </Section>
          </Section>

          <Hr style={divider} />

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              You're receiving this because you made a purchase at{" "}
              {siteConfig.name}.
            </Text>
            <Text style={footerLinks}>
              <a href={`${baseUrl}/unsubscribe`} style={link}>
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

const paragraph = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: "#333333",
  textAlign: "center" as const,
};

const discountSection = {
  backgroundColor: "#FEF3C7",
  borderRadius: "8px",
  padding: "20px",
  margin: "24px 0",
  textAlign: "center" as const,
};

const discountTitle = {
  fontSize: "18px",
  fontWeight: "bold",
  color: "#92400E",
  marginBottom: "8px",
};

const discountCodeStyle = {
  fontSize: "20px",
  color: "#78350F",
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

export default ReengagementEmail;
