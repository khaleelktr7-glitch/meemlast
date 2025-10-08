import React, { useState, useEffect, useMemo } from 'react';
import { Search, Loader2, Trophy, Users, Award, Medal, Download, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { Result, Team } from '../types';
import PosterPreviewModal from '../components/PosterPreviewModal';
import { useSiteSettings } from '../context/SiteSettingsContext';

const rankIcons = [
  { icon: Trophy, color: 'text-amber-400' },
  { icon: Medal, color: 'text-slate-400' },
  { icon: Award, color: 'text-amber-600' },
];

type GroupedResult = {
    event: string;
    category: string;
    year: string;
    result_number: number;
    winners: Result[];
    poster_url_1?: string | null;
    poster_url_2?: string | null;
    poster_url_3?: string | null;
    poster_url_4?: string | null;
    poster_url_5?: string | null;
};

const ProgramResultCard: React.FC<{
  group: GroupedResult;
  onPosterSelect: (url: string) => void;
}> = ({ group, onPosterSelect }) => {
  const topWinners = group.winners.slice(0, 3);
  const posters = [group.poster_url_1, group.poster_url_2, group.poster_url_3, group.poster_url_4, group.poster_url_5].filter(Boolean) as string[];
  
  return (
    <div className="bg-ui-surface rounded-2xl shadow-subtle p-6 flex flex-col h-full hover:shadow-subtle-lg hover:-translate-y-1 transition-all duration-300">
      <div className="flex-grow">
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-sm text-ui-text-secondary">{group.category}</p>
            <h3 className="text-lg font-bold text-ui-text-primary leading-tight">{group.event}</h3>
          </div>
          <div className="font-mono font-bold text-brand-primary text-xl bg-ui-background px-2 py-1 rounded-md">
            #{String(group.result_number).padStart(3, '0')}
          </div>
        </div>
        <div className="space-y-3">
          {topWinners.map((winner, index) => {
            const RankIcon = rankIcons[index]?.icon || Award;
            const iconColor = rankIcons[index]?.color || 'text-ui-text-secondary';
            return (
              <div key={winner.id} className="flex items-center gap-3 text-sm">
                <RankIcon className={`w-5 h-5 flex-shrink-0 ${iconColor}`} />
                <div className="truncate">
                  <p className="font-semibold text-ui-text-primary truncate">{winner.participant}</p>
                  <p className="text-ui-text-secondary truncate">{winner.school || 'Individual'}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {posters.length > 0 ? (
        <div className="mt-6">
            <p className="text-xs text-center text-ui-text-secondary mb-2">Select a poster to view</p>
            <div className="grid grid-cols-5 gap-1">
                {posters.map((url, index) => (
                    <button
                        key={url}
                        onClick={() => onPosterSelect(url)}
                        className="bg-brand-accent/10 text-brand-accent font-semibold text-xs py-2 rounded-lg flex items-center justify-center gap-1 hover:bg-brand-accent/20 transition-all"
                    >
                        <ImageIcon size={12} /> P{index + 1}
                    </button>
                ))}
            </div>
        </div>
      ) : (
        <div className="mt-6 w-full bg-gray-200 text-gray-500 font-semibold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 text-sm">
          <Download size={16} />
          Poster Not Available
        </div>
      )}
    </div>
  );
};

const TeamRankCard: React.FC<{ team: Team; rank: number }> = ({ team, rank }) => {
    const rankColorClasses = [
        'from-blue-500 to-blue-600 text-white',
        'from-blue-400 to-blue-500 text-white',
        'from-blue-300 to-blue-400 text-white',
    ];
    const cardColor = rank <= 3 ? rankColorClasses[rank - 1] : 'from-ui-surface to-ui-surface text-ui-text-primary';
    const RankIcon = rank <= 3 ? rankIcons[rank-1].icon : null;

    return (
        <div className={`relative rounded-2xl shadow-subtle p-5 flex items-center justify-between bg-gradient-to-r ${cardColor}`}>
            <div className="flex items-center gap-4">
                <div className={`font-bold text-3xl w-12 text-center opacity-80 ${rank > 3 ? 'text-ui-text-secondary' : ''}`}>
                    {rank}
                </div>
                <div className="truncate">
                    <p className="font-bold text-lg truncate">{team.name}</p>
                </div>
            </div>
            <div className="text-right flex items-center gap-2">
                {RankIcon && <RankIcon className="w-6 h-6 opacity-70" />}
                <p className="font-bold text-2xl">{team.points} <span className="text-sm font-normal opacity-80">pts</span></p>
            </div>
        </div>
    );
};


const Results: React.FC = () => {
  const [results, setResults] = useState<Result[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'program' | 'team'>('program');
  const [selectedPoster, setSelectedPoster] = useState<string | null>(null);
  const { settings, loading: settingsLoading } = useSiteSettings();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const [resultsResponse, teamsResponse] = await Promise.all([
          supabase.from('results').select('*').order('created_at', { ascending: false }),
          supabase.from('teams').select('*').order('points', { ascending: false })
        ]);

        if (resultsResponse.error) throw resultsResponse.error;
        setResults(resultsResponse.data || []);

        if (teamsResponse.error) throw teamsResponse.error;
        setTeams(teamsResponse.data || []);

      } catch (err: any) {
        setError("Could not fetch results. Please ensure your Supabase project is connected and running.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const groupedResults = useMemo(() => {
    const groups: { [key: string]: GroupedResult } = {};
    results.forEach(result => {
        const key = `${result.event}-${result.category}-${result.year}`;
        if (!groups[key]) {
            groups[key] = { event: result.event, category: result.category, year: result.year, result_number: result.result_number, winners: [], poster_url_1: result.poster_url_1, poster_url_2: result.poster_url_2, poster_url_3: result.poster_url_3, poster_url_4: result.poster_url_4, poster_url_5: result.poster_url_5 };
        }
        groups[key].winners.push(result);
    });
    Object.values(groups).forEach(group => group.winners.sort((a, b) => a.position - b.position));
    return Object.values(groups).sort((a, b) => new Date(b.winners[0].created_at).getTime() - new Date(a.winners[0].created_at).getTime());
  }, [results]);

  const filteredGroups = useMemo(() => groupedResults.filter(g =>
      g.event.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.category.toLowerCase().includes(searchTerm.toLowerCase())
  ), [groupedResults, searchTerm]);

  const filteredTeams = useMemo(() => teams.filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase())), [teams, searchTerm]);

  return (
    <div className="py-16 bg-ui-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="mb-8">
          <h1 className="text-4xl font-bold text-ui-text-primary mb-2">Results</h1>
          <p className="text-ui-text-secondary">
            {loading ? 'Loading...' : `Published ${activeTab === 'program' ? filteredGroups.length : filteredTeams.length} results`}
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="mb-8 space-y-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center bg-gray-200/50 rounded-full p-1.5">
              <button onClick={() => setActiveTab('program')} className={`px-6 py-2 rounded-full text-sm font-semibold transition-colors flex items-center gap-2 ${activeTab === 'program' ? 'bg-white text-brand-primary shadow-md' : 'text-ui-text-secondary hover:bg-black/5'}`}>
                <Trophy size={16} /> Program
              </button>
              <button onClick={() => setActiveTab('team')} className={`px-6 py-2 rounded-full text-sm font-semibold transition-colors flex items-center gap-2 ${activeTab === 'team' ? 'bg-white text-brand-primary shadow-md' : 'text-ui-text-secondary hover:bg-black/5'}`}>
                <Users size={16} /> Team
              </button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-ui-text-secondary/50 w-5 h-5" />
            <input type="text" placeholder={`Search by ${activeTab === 'program' ? 'program or category' : 'team name'}...`} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-12 pr-4 py-4 border border-transparent rounded-2xl focus:ring-2 focus:ring-brand-primary bg-ui-surface shadow-subtle" />
          </div>
        </motion.div>

        {loading ? (
          <div className="flex justify-center items-center py-12"><Loader2 className="w-8 h-8 text-brand-primary animate-spin" /></div>
        ) : error ? (
          <div className="text-center py-12">
            <div className="bg-rose-100 border border-rose-400 text-rose-700 px-4 py-3 rounded-2xl inline-block"><h3 className="font-bold">Connection Error</h3><p>{error}</p></div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === 'program' ? (
              <motion.div key="program-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                {filteredGroups.length === 0 ? (
                  <div className="text-center py-12"><div className="text-ui-text-secondary/40 text-6xl mb-4">🔍</div><h3 className="text-xl font-semibold text-ui-text-secondary/80 mb-2">No Programs Found</h3><p className="text-ui-text-secondary/70">Try adjusting your search criteria.</p></div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredGroups.map((group, index) => (
                      <motion.div key={`${group.event}-${group.category}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: (index % 24) * 0.05 }}>
                        <ProgramResultCard group={group} onPosterSelect={setSelectedPoster} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div key="team-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                {!settingsLoading && settings.results_banner_text && (
                    <div className="mb-6 text-center bg-brand-primary text-white font-bold py-3 rounded-xl shadow-lg">
                        {settings.results_banner_text}
                    </div>
                )}
                {filteredTeams.length === 0 ? (
                  <div className="text-center py-12"><div className="text-ui-text-secondary/40 text-6xl mb-4">👥</div><h3 className="text-xl font-semibold text-ui-text-secondary/80 mb-2">No Teams Found</h3><p className="text-ui-text-secondary/70">Try adjusting your search criteria.</p></div>
                ) : (
                  <div className="space-y-3">
                    {filteredTeams.map((team, index) => (
                      <motion.div key={team.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: index * 0.05 }}>
                        <TeamRankCard team={team} rank={index + 1} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
      <AnimatePresence>
        {selectedPoster && <PosterPreviewModal posterUrl={selectedPoster} onClose={() => setSelectedPoster(null)} />}
      </AnimatePresence>
    </div>
  );
};

export default Results;
