import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Trash } from 'lucide-react';
import { useSongs } from '../context/SongContext';
import { useSession } from '../context/SessionContext';
import { useAppContext } from '../context/AppContext'; // Import de useAppContext
import { Song, SongCategory, CATEGORY_COLORS } from '../types';

// Ajustement du type pour initialSong pour correspondre à ce qui est passé à addSong
const initialSong: Omit<Song, 'id' | 'user_id' | 'created_at' | 'updated_at'> = {
  title: '',
  category: 'angola',
  mnemonic: '',
  lyrics: '',
  mediaLink: '',
};

export const SongForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { songs, addSong, editSong, deleteSong } = useSongs();
  const { userProfile, loading: sessionLoading } = useSession();
  const { appSettings } = useAppContext(); // Utilisation du nouveau contexte pour le mode sombre
  const isAdmin = userProfile?.role === 'admin';
  // Le type de formData doit correspondre à initialSong
  const [formData, setFormData] = useState<Omit<Song, 'id' | 'user_id' | 'created_at' | 'updated_at'>>(initialSong);
  const [error, setError] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!sessionLoading) {
      if ((!id && !isAdmin) || (id && !isAdmin)) {
        navigate('/');
      }
    }
  }, [id, isAdmin, navigate, sessionLoading]);

  useEffect(() => {
    if (id) {
      const song = songs.find(s => s.id === id);
      if (song) {
        setFormData({
          title: song.title,
          category: song.category,
          mnemonic: song.mnemonic,
          lyrics: song.lyrics,
          mediaLink: song.mediaLink,
        });
      }
    }
  }, [id, songs]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title && !formData.mnemonic) {
      setError('Le titre ou la phrase mnémotechnique est obligatoire');
      return;
    }
    
    setError('');
    setIsSaving(true);
    try {
      if (id) {
        const existingSong = songs.find(s => s.id === id);
        if (!existingSong) {
          throw new Error('Chant introuvable.');
        }
        await editSong({ ...formData, id, user_id: existingSong.user_id, created_at: existingSong.created_at, updated_at: existingSong.updated_at });
      } else {
        await addSong(formData);
      }
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d\'enregistrer le chant. Veuillez réessayer.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (id && window.confirm('Voulez-vous vraiment supprimer ce chant ?')) {
      setError('');
      setIsDeleting(true);
      try {
        await deleteSong(id);
        navigate('/');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Impossible de supprimer le chant. Veuillez réessayer.');
      } finally {
        setIsDeleting(false);
      }
    }
  };

  if (sessionLoading || (!id && !isAdmin) || (id && !isAdmin)) {
    return null; 
  }

  const isEditing = !!id;

  return (
    <div className={`p-4 pb-20 min-h-screen ${appSettings.isAppDarkMode ? 'bg-gray-900 text-gray-200' : 'bg-gray-50 text-gray-900'}`}>
      <div className="flex items-center justify-between mb-6 pt-safe-area">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-xl font-bold">
          {id ? 'Modifier le chant' : 'Ajouter un chant'}
        </h1>
        <div className="w-10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium mb-1">
            Titre
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200"
            disabled={isEditing && !isAdmin}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Catégorie
          </label>
          <select
            value={formData.category}
            onChange={e => setFormData(prev => ({ ...prev, category: e.target.value as SongCategory }))}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200"
            style={{ backgroundColor: `${CATEGORY_COLORS[formData.category]}15` }}
            disabled={isEditing && !isAdmin}
          >
            <option value="angola">Angola</option>
            <option value="saoBentoPequeno">São Bento Pequeno</option>
            <option value="saoBentoGrande">São Bento Grande</option>
            <option value="sambaDeRoda">Samba de roda</option>
            <option value="maculele">Maculêlê</option>
            <option value="puxadaDeRede">Puxada de rede</option>
            <option value="autre">Autre</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Phrase mnémotechnique
          </label>
          <input
            type="text"
            value={formData.mnemonic || ''}
            onChange={e => setFormData(prev => ({ ...prev, mnemonic: e.target.value }))}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200"
            disabled={isEditing && !isAdmin}
          />
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Le titre ou la phrase mnémotechnique est obligatoire
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">
            Paroles
          </label>
          <textarea
            value={formData.lyrics || ''}
            onChange={e => setFormData(prev => ({ ...prev, lyrics: e.target.value }))}
            rows={4}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200"
            disabled={isEditing && !isAdmin}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Lien média
          </label>
          <input
            type="url"
            value={formData.mediaLink || ''}
            onChange={e => setFormData(prev => ({ ...prev, mediaLink: e.target.value }))}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200"
            disabled={isEditing && !isAdmin}
          />
        </div>

        <div className="flex space-x-4">
          <button
            type="submit"
            className={`flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium flex items-center justify-center space-x-2 ${
              (isEditing && !isAdmin) || isSaving || isDeleting ? 'opacity-50 cursor-not-allowed' : 'hover:bg-blue-700'
            }`}
            disabled={(isEditing && !isAdmin) || isSaving || isDeleting}
          >
            <Save size={20} />
            <span>{isSaving ? 'Enregistrement...' : 'Enregistrer'}</span>
          </button>
          {id && isAdmin && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSaving || isDeleting}
              className="px-4 py-3 text-red-600 border border-red-600 rounded-lg font-medium flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-900 dark:text-red-400 dark:border-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash size={20} />
            </button>
          )}
        </div>
      </form>
    </div>
  );
};