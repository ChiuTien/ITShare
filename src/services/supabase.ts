import { createClient } from '@supabase/supabase-js';

import { auth } from './firebase';

// Configuration Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Initialisation du client Supabase
export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    accessToken: async () => {
      const utilisateur = auth.currentUser;
      return utilisateur ? utilisateur.getIdToken() : null;
    }
  }
);