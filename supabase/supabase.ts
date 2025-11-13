// lib/supabase.js or lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://grxoyqpsznwepsdhqkxk.supabase.co'     // ← replace this
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdyeG95cXBzem53ZXBzZGhxa3hrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3MzI2MTYsImV4cCI6MjA2OTMwODYxNn0.itAqlb4ahJjr212UFzwvekcVP5kI2q1Y0dT4U8u7kAc'             // ← replace this

export const supabase = createClient(supabaseUrl, supabaseKey)
