import { useState } from 'react';
import { Clock, LogOut, RefreshCw } from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { supabase } from '../integrations/supabase/client';

export const PendingAccess = () => {
  const { refreshProfile } = useSession();
  const [checking, setChecking] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleCheckAccess = async () => {
    setChecking(true);
    await refreshProfile();
    setChecking(false);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Erreur lors de la déconnexion:', error.message);
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 p-8 rounded-lg shadow-md text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/40">
          <Clock size={24} className="text-[#0467B0] dark:text-blue-300" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">Accès en attente</h1>
        <p className="text-gray-700 dark:text-gray-300 mb-8">
          Ton compte est bien créé, mais ton accès à CapoCanto n'est pas encore activé. Demande à un administrateur d'activer ton accès.
        </p>
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleCheckAccess}
            disabled={checking || signingOut}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-[#0467B0] text-white rounded-lg hover:bg-[#03548f] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <RefreshCw size={18} className={checking ? 'animate-spin' : ''} />
            <span>{checking ? 'Vérification...' : 'Vérifier mon accès'}</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={checking || signingOut}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <LogOut size={18} />
            <span>{signingOut ? 'Déconnexion...' : 'Se déconnecter'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
