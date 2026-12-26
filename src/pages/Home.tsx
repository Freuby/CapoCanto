import React, { useState, useEffect } from 'react';
import { Settings, Trash2, DownloadCloud, Search, ChevronDown, X, HelpCircle, LayoutGrid, List } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSongs } from '../context/SongContext';
import { useSession } from '../context/SessionContext';
import { useAppContext } from '../context/AppContext';
import { SongCard } from '../components/SongCard';
import { CATEGORY_COLORS, SongCategory } from '../types';
import { ImportModal } from '../components/ImportModal';
import { ImportExportActions } from '../components/ImportExportActions';
import { HelpModal } from '../components/HelpModal'; // Import du nouveau composant

interface CategorySectionProps {
  title: string;
  category: SongCategory;
  color: string;
  loading: boolean;
  searchQuery: string;
  viewMode?: 'grid' | 'list';
}

const CategorySection: React.FC<CategorySectionProps> = ({ title, category, color, loading, searchQuery, viewMode = 'grid' }) => {
  const { songs } = useSongs();
  const [isExpanded, setIsExpanded] = useState(true);

  const filteredSongs = songs
    .filter(song => song.category === category)
    .filter(song => {
      const query = searchQuery.toLowerCase();
      return (
        song.title.toLowerCase().includes(query) ||
        (song.mnemonic && song.mnemonic.toLowerCase().includes(query)) ||
        (song.lyrics && song.lyrics.toLowerCase().includes(query))
      );
    })
    .sort((a, b) => a.title.localeCompare(b.title, 'fr'));

  const songCountText = filteredSongs.length <= 1 
    ? `${filteredSongs.length} chant` 
    : `${filteredSongs.length} chants`;

  return (
    <section className="mb-8">
      <div className="flex justify-between items-center mb-4">
        <button 
          onClick={() => setIsExpanded(!isExpanded)} 
          className="flex items-center space-x-2 focus:outline-none"
        >
          <ChevronDown size={20} className={`transition-transform ${isExpanded ? 'rotate-0' : '-rotate-90'}`} style={{ color }} />
          <h2 className="text-xl font-bold" style={{ color }}>
            {title}
          </h2>
        </button>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {songCountText}
        </span>
      </div>
      {isExpanded && (
        loading ? (
          <div className="text-center text-gray-500 dark:text-gray-400">Chargement des chants...</div>
        ) : filteredSongs.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400">Aucun chant dans cette catégorie.</div>
        ) : (
          <div className={viewMode === 'grid' ? 'space-y-4' : 'space-y-1'}>
            {filteredSongs.map(song => (
              <SongCard key={song.id} song={song} viewMode={viewMode} />
            ))}
          </div>
        )
      )}
    </section>
  );
};

export const Home = () => {
  const { selectedSongs, deleteSelectedSongs, clearSelection, songs, importSongs, loadingSongs } = useSongs();
  const { userProfile } = useSession();
  const { appSettings } = useAppContext();
  const isAdmin = userProfile?.role === 'admin';

  const [showImportModal, setShowImportModal] = useState(false);
  const [showImportExportActions, setShowImportExportActions] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false); // Nouvel état pour la modale d'aide
  // Charger le mode de vue depuis localStorage dès le montage (persiste après navigation)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    const saved = localStorage.getItem('viewMode') as 'grid' | 'list' | null;
    return saved === 'list' ? 'list' : 'grid';
  });

  // Logique pour afficher la modale d'aide la première fois
  useEffect(() => {
    const hasSeenHelp = localStorage.getItem('hasSeenHelp');
    if (!hasSeenHelp) {
      setShowHelpModal(true);
      localStorage.setItem('hasSeenHelp', 'true');
    }
  }, []);

  // Sauvegarder le mode de vue à chaque changement
  useEffect(() => {
    localStorage.setItem('viewMode', viewMode);
  }, [viewMode]);

  const handleDeleteSelected = async () => {
    if (window.confirm(`Voulez-vous vraiment supprimer ${selectedSongs.size} chant(s) ?`)) {
      try {
        await deleteSelectedSongs();
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Impossible de supprimer les chants sélectionnés. Veuillez réessayer.');
      }
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['title', 'category', 'mnemonic', 'lyrics', 'mediaLink'].join(','),
      ...songs.map(song => [
        `"${song.title.replace(/"/g, '""')}"`,
        song.category,
        `"${(song.mnemonic || '').replace(/"/g, '""')}"`,
        `"${(song.lyrics || '').replace(/"/g, '""')}"`,
        `"${(song.mediaLink || '').replace(/"/g, '""')}"`,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'chants-capoeira.csv';
    link.click();
  };

  return (
    <div className={`min-h-screen ${appSettings.isAppDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="sticky top-0 bg-black z-50 px-4 pt-safe-area pb-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold truncate text-white">CapoCanto</h1>
          <div className="flex space-x-2 ml-2">
            {isAdmin && selectedSongs.size > 0 && (
              <>
                <button
                  onClick={handleDeleteSelected}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-full"
                  title="Supprimer la sélection"
                >
                  <Trash2 size={20} />
                </button>
                <button
                  onClick={clearSelection}
                  className="p-2 text-white hover:bg-gray-700 rounded-full"
                >
                  Annuler
                </button>
              </>
            )}
            {isAdmin && (
              <button
                onClick={() => setShowImportExportActions(true)}
                className="p-2 hover:bg-gray-700 rounded-full"
                title="Actions d'import/export"
              >
                <DownloadCloud size={24} className="text-white" />
              </button>
            )}
            <button
              onClick={() => setShowSearchBar(prev => !prev)}
              className="p-2 hover:bg-gray-700 rounded-full"
              title="Rechercher"
            >
              <Search size={24} className="text-white" />
            </button>
            <button
              onClick={() => setShowHelpModal(true)} // Bouton pour ouvrir la modale d'aide
              className="p-2 hover:bg-gray-700 rounded-full"
              title="Aide"
            >
              <HelpCircle size={24} className="text-white" />
            </button>
            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className="p-2 hover:bg-gray-700 rounded-full"
              title={viewMode === 'grid' ? 'Vue liste' : 'Vue grille'}
            >
              {viewMode === 'grid' ? (
                <List size={20} className="text-white" />
              ) : (
                <LayoutGrid size={20} className="text-white" />
              )}
            </button>
            <Link
              to="/settings"
              className="p-2 hover:bg-gray-700 rounded-full"
            >
              <Settings size={24} className="text-white" />
            </Link>
          </div>
        </div>

        {showSearchBar && (
          <div className="relative mt-4">
            <input
              type="text"
              placeholder="Rechercher un chant..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 pr-10"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                title="Effacer la recherche"
              >
                <X size={20} />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="px-4 pt-4 pb-20 safe-area-inset-bottom">
        <CategorySection
          title="Angola"
          category="angola"
          color={CATEGORY_COLORS.angola}
          loading={loadingSongs}
          searchQuery={searchQuery}
          viewMode={viewMode}
        />
        <CategorySection
          title="São Bento Pequeno"
          category="saoBentoPequeno"
          color={CATEGORY_COLORS.saoBentoPequeno}
          loading={loadingSongs}
          searchQuery={searchQuery}
          viewMode={viewMode}
        />
        <CategorySection
          title="São Bento Grande"
          category="saoBentoGrande"
          color={CATEGORY_COLORS.saoBentoGrande}
          loading={loadingSongs}
          searchQuery={searchQuery}
          viewMode={viewMode}
        />
        <CategorySection
          title="Samba de roda"
          category="sambaDeRoda"
          color={CATEGORY_COLORS.sambaDeRoda}
          loading={loadingSongs}
          searchQuery={searchQuery}
          viewMode={viewMode}
        />
        <CategorySection
          title="Maculêlê"
          category="maculele"
          color={CATEGORY_COLORS.maculele}
          loading={loadingSongs}
          searchQuery={searchQuery}
          viewMode={viewMode}
        />
        <CategorySection
          title="Puxada de rede"
          category="puxadaDeRede"
          color={CATEGORY_COLORS.puxadaDeRede}
          loading={loadingSongs}
          searchQuery={searchQuery}
          viewMode={viewMode}
        />
        <CategorySection
          title="Autre"
          category="autre"
          color={CATEGORY_COLORS.autre}
          loading={loadingSongs}
          searchQuery={searchQuery}
          viewMode={viewMode}
        />
      </div>

      {isAdmin && (
        <ImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          onImport={importSongs}
        />
      )}

      {isAdmin && (
        <ImportExportActions
          isOpen={showImportExportActions}
          onClose={() => setShowImportExportActions(false)}
          onImportClick={() => setShowImportModal(true)}
          onExportClick={handleExport}
        />
      )}

      <HelpModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        isAdmin={isAdmin} // Passage de la prop isAdmin
      />
    </div>
  );
};