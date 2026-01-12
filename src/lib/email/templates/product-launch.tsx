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

interface ProductLaunchEmailProps {
  productName: string;
  productDescription: string;
  productPrice: number;
  productUrl: string;
  productImage?: string;
  launchDiscount?: {
    code: string;
    percent: number;
    expiresIn: string;
  };
  recipientName?: string;
}

const baseUrl = siteConfig.url;

export function ProductLaunchEmail({
  productName,
  productDescription,
  productPrice,
  productUrl,
  productImage,
  launchDiscount,
  recipientName,
}: ProductLaunchEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>🚀 Just Launched: {productName} - Get it now!</Preview>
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

          {/* Announcement Banner */}
          <Section style={banner}>
            <Text style={bannerText}>🚀 NEW PRODUCT LAUNCH</Text>
          </Section>

          {/* Main Content */}
          <Section style={mainContent}>
            {recipientName && (
              <Text style={greeting}>Hey {recipientName},</Text>
            )}

            <Heading style={heading}>Introducing: {productName}</Heading>

            {productImage && (
              <Img
                src={productImage}
                alt={productName}
                width="100%"
                style={productImageStyle}
              />
            )}

            <Text style={description}>{productDescription}</Text>

            <Section style={priceSection}>
              <Text style={priceLabel}>Launch Price</Text>
              <Text style={price}>${productPrice}</Text>
            </Section>

            {launchDiscount && (
              <Section style={discountSection}>
                <Text style={discountTitle}>
                  🎁 Exclusive Launch Offer: {launchDiscount.percent}% OFF
                </Text>
                <Text style={discountCode}>
                  Use code: <strong>{launchDiscount.code}</strong>
                </Text>
                <Text style={discountExpiry}>
                  Expires in {launchDiscount.expiresIn}
                </Text>
              </Section>
            )}

            <Section style={ctaSection}>
              <Button href={productUrl} style={ctaButton}>
                Get {productName} Now →
              </Button>
            </Section>
          </Section>

          <Hr style={divider} />

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              You're receiving this because you're subscribed to{" "}
              {siteConfig.name}
              updates.
            </Text>
            <Text style={footerLinks}>
              <a href={`${baseUrl}/unsubscribe`} style={link}>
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

const banner = {
  backgroundColor: "purple-600",
  borderRadius: "8px 8px 0 0",
  padding: "12px",
  textAlign: "center" as const,
};

const bannerText = {
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: "bold",
  letterSpacing: "1px",
  margin: 0,
};

const mainContent = {
  backgroundColor: "#ffffff",
  borderRadius: "0 0 8px 8px",
  padding: "40px",
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
};

const greeting = {
  fontSize: "16px",
  color: "#666666",
  marginBottom: "16px",
};

const heading = {
  fontSize: "28px",
  fontWeight: "bold",
  color: "#070707",
  marginBottom: "24px",
  textAlign: "center" as const,
  lineHeight: 1.3,
};

const productImageStyle = {
  borderRadius: "8px",
  marginBottom: "24px",
};

const description = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: "#333333",
  marginBottom: "24px",
};

const priceSection = {
  textAlign: "center" as const,
  backgroundColor: "#f9f9f9",
  borderRadius: "8px",
  padding: "20px",
  marginBottom: "24px",
};

const priceLabel = {
  fontSize: "12px",
  color: "#666666",
  textTransform: "uppercase" as const,
  letterSpacing: "1px",
  marginBottom: "4px",
};

const price = {
  fontSize: "36px",
  fontWeight: "bold",
  color: "#CB0000",
  margin: 0,
};

const discountSection = {
  backgroundColor: "#FEF3C7",
  borderRadius: "8px",
  padding: "20px",
  marginBottom: "24px",
  textAlign: "center" as const,
};

const discountTitle = {
  fontSize: "18px",
  fontWeight: "bold",
  color: "#92400E",
  marginBottom: "8px",
};

const discountCode = {
  fontSize: "20px",
  color: "#78350F",
  marginBottom: "4px",
};

const discountExpiry = {
  fontSize: "12px",
  color: "#92400E",
};

const ctaSection = {
  textAlign: "center" as const,
  marginTop: "24px",
};

const ctaButton = {
  backgroundColor: "#CB0000",
  color: "#ffffff",
  fontSize: "18px",
  fontWeight: "bold",
  padding: "16px 40px",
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

export default ProductLaunchEmail;
