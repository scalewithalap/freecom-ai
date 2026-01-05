-- ============================================================================
-- FAQ SEED DATA MIGRATION
-- ============================================================================
-- Migrates hardcoded FAQs from frontend components to database
-- Source: src/components/homepage/FAQSection.tsx (8 items)
-- Source: src/app/pricing/page.tsx (5 items)
-- ============================================================================

-- First, ensure "Billing & Subscriptions" category exists for pricing FAQs
INSERT INTO faq_categories (name, slug, description, display_order, icon, is_active)
VALUES ('Billing & Subscriptions', 'billing', 'Questions about payments, subscriptions, and refunds', 3, 'credit-card', TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Homepage General FAQs (assigned to General category)
INSERT INTO faqs (category_id, question, answer, display_order, is_featured, is_active)
SELECT 
  (SELECT id FROM faq_categories WHERE slug = 'general'),
  question,
  answer,
  row_number,
  is_featured,
  TRUE
FROM (VALUES
  (1, 'What happens after I purchase a product?', 
   'After your purchase is confirmed, you''ll receive immediate access to download your product. All purchases are available in your account dashboard under ''My Downloads''. You''ll also receive a confirmation email with download links.', TRUE),
  
  (2, 'What is your refund policy?', 
   'Due to the nature of digital products, all sales are final. We encourage you to review product descriptions, previews, and sample content carefully before purchasing. If you experience technical issues accessing your purchase, our support team is here to help resolve them.', FALSE),
  
  (3, 'What''s included in the Premium subscription?', 
   'Premium subscribers get at least extra 10% off all purchases, exclusive access to AI Tools and premium-only products & bundles, early access to new releases, and priority customer support with 24-hour response times.', TRUE),
  
  (4, 'Can I cancel my subscription anytime?', 
   'Yes! You can cancel your subscription at any time from your account settings. You''ll continue to have access to all premium benefits until the end of your current billing period. Any products you''ve purchased remain yours forever.', FALSE),
  
  (5, 'Do purchased products receive updates?', 
   'Yes! All digital products include lifetime updates at no additional cost. When we improve or expand a product, you''ll receive the updated version automatically in your downloads section.', FALSE),
  
  (6, 'What payment methods do you accept?', 
   'We accept all major credit cards (Visa, Mastercard, American Express), PayPal, and Apple Pay through our secure payment processor. All transactions are encrypted and secure.', FALSE),
  
  (7, 'Can I share my purchases with my team?', 
   'Our individual licenses are for personal use. If you need team access, please check our bundle offerings or contact us for team/enterprise licensing options.', FALSE),
  
  (8, 'How do I get support if I need help?', 
   'You can reach our support team through the Contact page or by emailing contact@zeroheadache.co. Free users typically receive responses within 48-72 hours, while Premium subscribers get priority support with responses within 24 hours.', FALSE)
) AS v(row_number, question, answer, is_featured)
ON CONFLICT DO NOTHING;

-- Pricing Page FAQs (assigned to Billing category)
INSERT INTO faqs (category_id, question, answer, display_order, is_featured, is_active)
SELECT 
  (SELECT id FROM faq_categories WHERE slug = 'billing'),
  question,
  answer,
  row_number,
  FALSE,
  TRUE
FROM (VALUES
  (1, 'Can I switch plans anytime?', 
   'Yes! You can upgrade or downgrade your plan at any time. When upgrading, you''ll be charged the prorated difference. When downgrading, the change takes effect at your next billing cycle.'),
  
  (2, 'What happens to my AI credits if I cancel?', 
   'Your AI credits remain available until the end of your current billing period. After that, any unused credits expire. We recommend using your credits before canceling.'),
  
  (3, 'Do store discounts apply to bundles?', 
   'Yes! Your subscriber discount applies to all products and bundles in our store, stacking with any existing promotions.'),
  
  (4, 'What are AI credits used for?', 
   'AI credits power our AI tools: Content Studio for marketing copy, Business Brain for strategic advice, and Document Analyzer. Each generation consumes 1 credit.'),
  
  (5, 'Is there a free trial?', 
   'We don''t offer a free trial, but you can browse our shop and use the AI Concierge chat for free. If you''re not satisfied, we offer a 14-day money-back guarantee on all subscriptions.')
) AS v(row_number, question, answer)
ON CONFLICT DO NOTHING;
