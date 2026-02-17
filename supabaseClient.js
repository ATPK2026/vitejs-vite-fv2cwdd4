import { createClient } from '@supabase/supabase-js'

// Erstat de to tekster herunder med dine koder fra Supabase Settings -> API
const supabaseUrl = 'https://xhnxkfhzqrsbzymtulrr.supabase.co'
const supabaseAnonKey = 'sb_publishable_9wJ7BojZL2l59IXGi6zPJA_b_xCT70e'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)