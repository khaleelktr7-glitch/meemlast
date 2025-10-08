import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Search, Download, Loader2, Trophy, Medal, Award, Edit, UploadCloud } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Result } from '../../types';

const PosterUploadSlot: React.FC<{
  index: number;
  preview: string | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>, index: number) => void;
}> = ({ index, preview, onFileChange }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">Poster {index + 1}</label>
    <div className="flex items-center gap-4">
      {preview && <img src={preview} alt={`poster ${index + 1} preview`} className="w-16 h-20 object-cover rounded-md border" />}
      <div className="flex-1">
        <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
          <div className="space-y-1 text-center">
            <UploadCloud className="mx-auto h-10 w-10 text-gray-400" />
            <div className="flex text-sm text-gray-600 justify-center">
              <label htmlFor={`poster-upload-${index}`} className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500">
                <span>Upload a file</span>
                <input id={`poster-upload-${index}`} name={`poster-upload-${index}`} type="file" className="sr-only" onChange={(e) => onFileChange(e, index)} accept="image/png, image/jpeg, image/webp" />
              </label>
            </div>
            <p className="text-xs text-gray-500">PNG, JPG, WEBP up to 5MB</p>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const AdminResults: React.FC = () => {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCompetition, setEditingCompetition] = useState<{ event: string; category: string; year: string } | null>(null);
  
  const [posterFiles, setPosterFiles] = useState<(File | null)[]>(Array(5).fill(null));
  const [posterPreviews, setPosterPreviews] = useState<(string | null)[]>(Array(5).fill(null));

  const initialWinnersData = {
    program: '',
    category: '',
    year: '2025',
    result_number: '',
    poster_urls: Array(5).fill(null) as (string | null)[],
    winners: [
      { participant: '', school: '', position: 1 },
      { participant: '', school: '', position: 2 },
      { participant: '', school: '', position: 3 },
    ]
  };

  const [winnersData, setWinnersData] = useState(initialWinnersData);

  const fetchResults = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('results')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setError("Could not fetch results. Please check your Supabase connection.");
    } else {
      setResults(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchResults();
  }, []);

  const handleWinnerChange = (index: number, field: 'participant' | 'school', value: string) => {
    const updatedWinners = [...winnersData.winners];
    updatedWinners[index] = { ...updatedWinners[index], [field]: value };
    setWinnersData({ ...winnersData, winners: updatedWinners });
  };
  
  const handlePosterFileChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const newFiles = [...posterFiles];
      newFiles[index] = file;
      setPosterFiles(newFiles);

      const newPreviews = [...posterPreviews];
      newPreviews[index] = URL.createObjectURL(file);
      setPosterPreviews(newPreviews);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const uploadPromises = posterFiles.map((file, index) => {
        if (file) {
          const filePath = `public/${winnersData.program.replace(/\s+/g, '-')}-${index + 1}-${Date.now()}`;
          return supabase.storage.from('result_posters').upload(filePath, file);
        }
        return Promise.resolve(null);
      });

      const uploadResults = await Promise.all(uploadPromises);
      const finalPosterUrls = [...winnersData.poster_urls];

      for (let i = 0; i < uploadResults.length; i++) {
        const result = uploadResults[i];
        if (result && result.data) {
          const { data: urlData } = supabase.storage.from('result_posters').getPublicUrl(result.data.path);
          const oldUrl = finalPosterUrls[i];
          finalPosterUrls[i] = urlData.publicUrl;

          if (editingCompetition && oldUrl) {
            const oldFilePath = oldUrl.split('/result_posters/')[1];
            if (oldFilePath) {
              await supabase.storage.from('result_posters').remove([oldFilePath]);
            }
          }
        }
      }

      if (editingCompetition) {
        const { error: deleteError } = await supabase.from('results').delete().match(editingCompetition);
        if (deleteError) throw deleteError;
      }

      const resultsToInsert = winnersData.winners
        .filter(winner => winner.participant.trim() !== '')
        .map(winner => ({
          event: winnersData.program,
          category: winnersData.category,
          year: winnersData.year,
          participant: winner.participant,
          school: winner.school,
          position: winner.position,
          result_number: parseInt(winnersData.result_number, 10) || 0,
          poster_url_1: finalPosterUrls[0],
          poster_url_2: finalPosterUrls[1],
          poster_url_3: finalPosterUrls[2],
          poster_url_4: finalPosterUrls[3],
          poster_url_5: finalPosterUrls[4],
        }));

      if (resultsToInsert.length > 0) {
        const { error: insertError } = await supabase.from('results').insert(resultsToInsert);
        if (insertError) throw insertError;
      }
      
      await fetchResults();
      resetForm();

    } catch (err: any) {
      alert(`Error saving results: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setWinnersData(initialWinnersData);
    setEditingCompetition(null);
    setShowForm(false);
    setPosterFiles(Array(5).fill(null));
    setPosterPreviews(Array(5).fill(null));
  };

  const handleEdit = (competition: { event: string; category: string; year: string; winners: Result[] }) => {
    const firstWinner = competition.winners[0];
    const winnersForForm = [
      { participant: '', school: '', position: 1 }, { participant: '', school: '', position: 2 }, { participant: '', school: '', position: 3 },
    ];
    competition.winners.forEach(w => { if (w.position >= 1 && w.position <= 3) { winnersForForm[w.position - 1] = { participant: w.participant, school: w.school, position: w.position }; }});

    const posterUrls = [
        firstWinner?.poster_url_1, firstWinner?.poster_url_2, firstWinner?.poster_url_3, firstWinner?.poster_url_4, firstWinner?.poster_url_5
    ];
    
    setWinnersData({
      program: competition.event,
      category: competition.category,
      year: competition.year,
      result_number: firstWinner ? String(firstWinner.result_number) : '',
      poster_urls: posterUrls,
      winners: winnersForForm,
    });
    
    setPosterPreviews(posterUrls);
    setPosterFiles(Array(5).fill(null));

    setEditingCompetition({ event: competition.event, category: competition.category, year: competition.year });
    setShowForm(true);
  };

  const groupedResults = useMemo(() => {
    if (!results) return [];
    const groups: { [key: string]: { event: string; category: string; year: string; result_number: number; winners: Result[] } } = {};
    results.forEach(result => {
        const key = `${result.event}-${result.category}-${result.year}`;
        if (!groups[key]) {
            groups[key] = { event: result.event, category: result.category, year: result.year, result_number: result.result_number, winners: [] };
        }
        groups[key].winners.push(result);
    });
    Object.values(groups).forEach(g => g.winners.sort((a, b) => a.position - b.position));
    return Object.values(groups).sort((a, b) => new Date(b.winners[0].created_at).getTime() - new Date(a.winners[0].created_at).getTime());
  }, [results]);

  const filteredGroupedResults = useMemo(() => groupedResults.filter(g => g.event.toLowerCase().includes(searchTerm.toLowerCase()) || g.category.toLowerCase().includes(searchTerm.toLowerCase())), [groupedResults, searchTerm]);

  const handleDeleteCompetition = async (group: (typeof filteredGroupedResults)[0]) => {
    if (window.confirm(`Are you sure you want to delete all results for "${group.event} - ${group.category} (${group.year})"? This action cannot be undone.`)) {
      const { error } = await supabase.from('results').delete().match({ event: group.event, category: group.category, year: group.year });
      if (error) {
        alert(`Error deleting: ${error.message}`);
      } else {
        const posterUrlsToDelete = [group.winners[0].poster_url_1, group.winners[0].poster_url_2, group.winners[0].poster_url_3, group.winners[0].poster_url_4, group.winners[0].poster_url_5].filter(Boolean) as string[];
        const filePaths = posterUrlsToDelete.map(url => url.split('/result_posters/')[1]).filter(Boolean);
        if (filePaths.length > 0) {
            await supabase.storage.from('result_posters').remove(filePaths);
        }
        await fetchResults();
      }
    }
  };

  const handleDownload = () => {
    const headers = ['ID', 'Event', 'Category', 'Year', 'Result Number', 'Participant', 'School', 'Position', 'Poster URL 1', 'Poster URL 2', 'Poster URL 3', 'Poster URL 4', 'Poster URL 5', 'Created At'];
    const csvContent = [
      headers.join(','),
      ...results.map(r => [ `"${r.id}"`, `"${r.event.replace(/"/g, '""')}"`, `"${r.category.replace(/"/g, '""')}"`, `"${r.year}"`, r.result_number, `"${r.participant.replace(/"/g, '""')}"`, `"${r.school.replace(/"/g, '""')}"`, r.position, `"${r.poster_url_1 || ''}"`, `"${r.poster_url_2 || ''}"`, `"${r.poster_url_3 || ''}"`, `"${r.poster_url_4 || ''}"`, `"${r.poster_url_5 || ''}"`, `"${r.created_at}"` ].join(','))
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'muhimmath-results.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const winnerCards = [
    { place: '1st Place', icon: Trophy, color: 'brand-coral', required: true },
    { place: '2nd Place', icon: Medal, color: 'brand-light-blue', required: false },
    { place: '3rd Place', icon: Award, color: 'brand-dark-teal', required: false },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-ui-text-primary">Manage Results</h2>
          <p className="text-ui-text-secondary">Add, edit, and manage competition results and posters</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="bg-brand-mid-blue text-white px-4 py-2 rounded-lg hover:bg-brand-dark-blue transition-colors flex items-center gap-2">
          <Plus className="w-5 h-5" /> Add Winners
        </button>
      </div>

      <div className="bg-ui-surface rounded-lg shadow-md p-6">
        <div className="flex flex-col md:flex-row gap-4 justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input type="text" placeholder="Search results by program or category..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg" />
          </div>
          <button onClick={handleDownload} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2">
            <Download className="w-5 h-5" /> Export CSV
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {loading ? <div className="flex justify-center items-center py-12"><Loader2 className="w-8 h-8 text-brand-mid-blue animate-spin" /></div>
        : error ? <div className="text-center py-12 text-rose-600"><h3 className="text-xl font-semibold">Error loading results</h3><p>{error}</p></div>
        : filteredGroupedResults.length > 0 ? (
          filteredGroupedResults.map((group) => (
            <div key={`${group.event}-${group.category}-${group.year}`} className="bg-ui-surface rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4 border-b pb-4">
                <div>
                  <h3 className="text-xl font-bold text-ui-text-primary">{group.event}</h3>
                  <p className="text-sm text-gray-500">{group.category} - {group.year}</p>
                </div>
                <div className="flex items-center space-x-2">
                    <span className="font-bold text-brand-mid-blue text-lg">#{group.result_number}</span>
                  <button onClick={() => handleEdit(group)} className="text-blue-500 hover:text-blue-700 p-2 rounded-full hover:bg-blue-50" title="Edit winners"><Edit className="w-5 h-5" /></button>
                  <button onClick={() => handleDeleteCompetition(group)} className="text-rose-500 hover:text-rose-700 p-2 rounded-full hover:bg-rose-50" title="Delete competition"><Trash2 className="w-5 h-5" /></button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {group.winners.map((winner) => (
                  <div key={winner.id} className={`p-4 rounded-lg flex justify-between items-start ${ winner.position === 1 ? 'bg-brand-coral/10' : winner.position === 2 ? 'bg-brand-light-blue/10' : 'bg-brand-dark-teal/10' }`}>
                    <div>
                      <div className="font-bold text-lg">{winner.position === 1 ? '1st' : winner.position === 2 ? '2nd' : '3rd'} Place</div>
                      <div className="font-semibold text-gray-900">{winner.participant}</div>
                      <div className="text-sm text-gray-600">{winner.school || 'Individual'}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12 text-gray-500"><Trophy className="w-12 h-12 mx-auto text-gray-400 mb-4" /><h3 className="text-xl font-semibold">No Results Found</h3><p>Try clearing your search or adding new results.</p></div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-ui-surface rounded-lg p-8 w-full max-w-4xl max-h-[95vh] overflow-y-auto">
            <h3 className="text-2xl font-bold text-ui-text-primary mb-6">{editingCompetition ? 'Edit Winners' : 'Add Winners'}</h3>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Program *</label><input type="text" value={winnersData.program} onChange={(e) => setWinnersData({...winnersData, program: e.target.value})} className="w-full px-3 py-2 border rounded-lg disabled:bg-gray-100" required disabled={!!editingCompetition} /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Category *</label><select value={winnersData.category} onChange={(e) => setWinnersData({...winnersData, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg disabled:bg-gray-100" required disabled={!!editingCompetition}><option value="">Select Category</option><option value="General">General</option><option value="High Zone">High Zone</option><option value="Mid Zone">Mid Zone</option><option value="Low Zone">Low Zone</option></select></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Result Number *</label><input type="number" value={winnersData.result_number} onChange={(e) => setWinnersData({...winnersData, result_number: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Result Posters (Optional)</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[0, 1, 2, 3, 4].map(i => <PosterUploadSlot key={i} index={i} preview={posterPreviews[i]} onFileChange={handlePosterFileChange} />)}
                </div>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Winner Details</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {winnerCards.map((card, index) => (
                    <div key={card.place} className={`rounded-lg border-2 p-6 ${index === 0 ? 'bg-brand-coral/10 border-brand-coral/20' : index === 1 ? 'bg-brand-light-blue/10 border-brand-light-blue/20' : 'bg-brand-dark-teal/10 border-brand-dark-teal/20'}`}>
                      <div className="flex items-center gap-3 mb-4"><card.icon className={`w-6 h-6 text-${card.color}`} /><h5 className="font-bold text-lg text-gray-800">{card.place}</h5></div>
                      <div className="space-y-4">
                        <div><label className="block text-sm font-medium text-gray-700 mb-1">Participant Name {card.required && <span className="text-rose-500">*</span>}</label><input type="text" value={winnersData.winners[index].participant} onChange={(e) => handleWinnerChange(index, 'participant', e.target.value)} className="w-full px-3 py-2 border rounded-lg bg-white" required={card.required} /></div>
                        <div><label className="block text-sm font-medium text-gray-700 mb-1">Team Name</label><input type="text" value={winnersData.winners[index].school} onChange={(e) => handleWinnerChange(index, 'school', e.target.value)} className="w-full px-3 py-2 border rounded-lg bg-white" /></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-end space-x-4 pt-4">
                <button type="button" onClick={resetForm} className="bg-white text-gray-700 py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="bg-brand-mid-blue text-white py-2 px-6 rounded-lg hover:bg-brand-dark-blue disabled:opacity-50 flex items-center gap-2">{isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : (editingCompetition ? 'Update Winners' : 'Add Winners')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminResults;
