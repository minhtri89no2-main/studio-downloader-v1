-- Run this in your Supabase SQL Editor

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Videos Table
-- Stores metadata of the downloaded videos
CREATE TABLE videos (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    original_url TEXT NOT NULL,
    platform VARCHAR(50), -- e.g., 'tiktok', 'douyin', 'rednote', 'instagram', 'facebook'
    title TEXT,
    original_caption TEXT,
    thumbnail_url TEXT,
    storage_video_path TEXT, -- Path in Supabase Storage
    views_count BIGINT DEFAULT 0,
    likes_count BIGINT DEFAULT 0,
    comments_count BIGINT DEFAULT 0,
    shares_count BIGINT DEFAULT 0,
    author_name TEXT,
    author_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Tasks / Jobs Queue Table
-- Stores the state of background processes (downloading, transcribing, dubbing)
CREATE TYPE task_type AS ENUM ('download', 'transcribe', 'translate', 'tts', 'dubbing', 'full_pipeline');
CREATE TYPE task_status AS ENUM ('pending', 'processing', 'completed', 'failed');

CREATE TABLE tasks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    video_id UUID REFERENCES videos(id) ON DELETE SET NULL,
    type task_type NOT NULL,
    status task_status DEFAULT 'pending',
    progress INTEGER DEFAULT 0, -- 0 to 100
    parameters JSONB, -- Stores input params like target language, whisper model, etc.
    result_data JSONB, -- Stores output URLs (srt path, dubbed video path)
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_videos_modtime
    BEFORE UPDATE ON videos
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

CREATE TRIGGER update_tasks_modtime
    BEFORE UPDATE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();
