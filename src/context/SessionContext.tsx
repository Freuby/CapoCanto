import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../integrations/supabase/client';
import { useNavigate, useLocation } from 'react-router-dom';
import { Profile, hasCapoCantoAccess } from '../types'; // Import du type Profile

interface SessionContextType {
  session: Session | null;
  loading: boolean;
  profileLoading: boolean;
  userProfile: Profile | null; // Ajout du profil utilisateur
  hasCapoCantoAccess: boolean;
  refreshProfile: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

const PROFILE_SELECT = 'id, first_name, last_name, avatar_url, email, role, can_access_capocanto, can_edit_roda, updated_at';

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null); // État pour le profil
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const profileRequestId = useRef(0);
  const navigate = useNavigate();
  const location = useLocation();

  const fetchUserProfile = useCallback(async (userId: string, options?: { keepVisible?: boolean }) => {
    const requestId = ++profileRequestId.current;

    if (!options?.keepVisible) {
      setProfileLoading(true);
    }

    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_SELECT)
      .eq('id', userId)
      .single();

    if (requestId !== profileRequestId.current) {
      return;
    }

    if (error) {
      console.error('Erreur lors de la récupération du profil utilisateur:', error);
      setUserProfile(null);
    } else {
      setUserProfile(data as Profile);
    }

    if (!options?.keepVisible) {
      setProfileLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) {
      return;
    }

    await fetchUserProfile(session.user.id, { keepVisible: true });
  }, [session, fetchUserProfile]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);

      if (currentSession) {
        setProfileLoading(true);
        setLoading(false);
        fetchUserProfile(currentSession.user.id); // Récupérer le profil lors de la connexion
        if (location.pathname === '/login') {
          navigate('/');
        }
      } else {
        profileRequestId.current += 1;
        setUserProfile(null); // Effacer le profil lors de la déconnexion
        setProfileLoading(false);
        setLoading(false);
        if (location.pathname !== '/login') {
          navigate('/login');
        }
      }
    });

    // Récupérer la session initiale et le profil
    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      setSession(initialSession);
      if (initialSession) {
        setProfileLoading(true);
        setLoading(false);
        await fetchUserProfile(initialSession.user.id); // Récupérer le profil pour la session initiale
        if (location.pathname === '/login') {
          navigate('/');
        }
      } else {
        setLoading(false);
        if (location.pathname !== '/login') {
          navigate('/login');
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, location.pathname, fetchUserProfile]);

  return (
    <SessionContext.Provider value={{
      session,
      loading,
      profileLoading,
      userProfile,
      hasCapoCantoAccess: hasCapoCantoAccess(userProfile),
      refreshProfile,
    }}>
      {children}
    </SessionContext.Provider>
  );
};

export const useSession = () => {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
};
