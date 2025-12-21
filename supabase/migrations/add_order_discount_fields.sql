-- Migration: Add buyer_email, discount_code, and discount_amount to orders table
-- Run this in your Supabase SQL Editor

-- Add buyer_email column for guest checkout email tracking
ALTER TABLE orders ADD COLUMN IF NOT EXISTS buyer_email TEXT;

-- Add discount_code column to track which coupon was used
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_code TEXT;

-- Add discount_amount column to track how much was saved
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10, 2);

-- Add index for faster coupon usage lookup
CREATE INDEX IF NOT EXISTS idx_orders_discount_code ON orders(discount_code);
