import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://gymrqhwkuaqwepwvelvt.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_eFdmDtVOuCwAwVQsAlLRNg_mHr2pMsq";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
