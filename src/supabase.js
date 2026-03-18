import { createClient } from '@supabase/supabase-js'

// ============================================
//  在这里填入你的 Supabase 项目信息
//  （从 Supabase 后台 → Settings → API 复制）
// ============================================
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://imsvtbwsqhanhqbketcc.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imltc3Z0YndzcWhhbmhxYmtldGNjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4MTQ1NjIsImV4cCI6MjA4OTM5MDU2Mn0.REf2jaRVn5TAnY3VJxhWWeU2zWQOnhC9S9ezeFXEpQc'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
