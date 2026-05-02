-- SQL Schema for La Casa de Venta
-- Run these commands in your Supabase SQL Editor

-- 1. Create the 'houses' table
CREATE TABLE houses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT now(),
    content TEXT NOT NULL,
    location TEXT, -- City/Area name
    coords_lat DECIMAL, -- Latitude for Google Maps
    coords_lng DECIMAL, -- Longitude for Google Maps
    price TEXT, -- Price (e.g., "1500 DT / mois")
    rooms TEXT, -- e.g., "S+2"
    surface TEXT, -- e.g., "120 m²"
    number TEXT, -- Agency contact number
    images TEXT[] DEFAULT '{}', -- Array of image URLs (Supabase Storage)
    videos TEXT[] DEFAULT '{}', -- Array of video URLs
    location_embed TEXT -- Optional: iframe embed code
);

-- 2. Create the 'messages' table for contact forms
CREATE TABLE messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT now(),
    post_id UUID REFERENCES houses(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    contact_info TEXT NOT NULL,
    message TEXT NOT NULL,
    subject TEXT,
    status TEXT DEFAULT 'unread'
);

-- 3. Setup Storage
-- Note: You must manually create a public bucket named 'property-assets' in the Supabase Dashboard.

-- 4. Enable Row Level Security (RLS)
ALTER TABLE houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Allow public read access to houses
CREATE POLICY "Public read houses" ON houses FOR SELECT USING (true);

-- Allow public insert to messages (for contact forms)
CREATE POLICY "Public insert messages" ON messages FOR INSERT WITH CHECK (true);
