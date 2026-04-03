import { useState, useEffect } from 'react';
import { User, db } from '../lib/firebase';
import { collection, query, where, onSnapshot, deleteDoc, doc, updateDoc, getDocs } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Trash2, ExternalLink, Folder, ChevronRight, Search, Loader2, Download, Sparkles, Wand2, Save, Bookmark } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { customizeMarkdown } from '../lib/gemini';

export default function Saved({ user }: { user: User | null }) {
  const [scrapes, setScrapes] = useState<any[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedScrape, setSelectedScrape] = useState<any | null>(null);
  const [customizing, setCustomizing] = useState(false);
  const [instruction, setInstruction] = useState('');

  useEffect(() => {
    if (!user || !db) {
      setLoading(false);
      return;
    }

    const qScrapes = query(collection(db, 'scrapes'), where('uid', '==', user.uid));
    const unsubscribeScrapes = onSnapshot(qScrapes, (snapshot) => {
      setScrapes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    const qFolders = query(collection(db, 'folders'), where('uid', '==', user.uid));
    const unsubscribeFolders = onSnapshot(qFolders, (snapshot) => {
      setFolders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeScrapes();
      unsubscribeFolders();
    };
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!db || !window.confirm('Are you sure you want to delete this?')) return;
    try {
      await deleteDoc(doc(db, 'scrapes', id));
      if (selectedScrape?.id === id) setSelectedScrape(null);
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const handleMoveToFolder = async (scrapeId: string, folderId: string | null) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'scrapes', scrapeId), { folderId });
      if (selectedScrape?.id === scrapeId) setSelectedScrape({ ...selectedScrape, folderId });
    } catch (error) {
      console.error('Move error:', error);
    }
  };

  const handleCustomize = async () => {
    if (!selectedScrape || !instruction.trim() || !db) return;

    setCustomizing(true);
    try {
      const updatedMarkdown = await customizeMarkdown(selectedScrape.markdown, instruction);
      await updateDoc(doc(db, 'scrapes', selectedScrape.id), { markdown: updatedMarkdown });
      setSelectedScrape({ ...selectedScrape, markdown: updatedMarkdown });
      setInstruction('');
    } catch (error) {
      console.error('Customization error:', error);
    } finally {
      setCustomizing(false);
    }
  };

  const handleExport = (scrape: any) => {
    const blob = new Blob([scrape.markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scrape.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const filteredScrapes = scrapes.filter(s =>
    s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.url.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
        <div className="bg-indigo-50 p-4 rounded-full">
          <Bookmark className="w-12 h-12 text-indigo-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Sign in to view your library</h2>
        <p className="text-slate-500 max-w-sm">Your saved markdown files will appear here once you sign in.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Your Library</h1>
          <p className="text-slate-500">{scrapes.length} items saved</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search your library..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm shadow-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            </div>
          ) : filteredScrapes.length === 0 ? (
            <div className="text-center py-12 bg-white border border-dashed border-slate-200 rounded-2xl">
              <p className="text-slate-400 text-sm italic">No items found</p>
            </div>
          ) : (
            filteredScrapes.map((scrape) => (
              <motion.button
                layoutId={scrape.id}
                key={scrape.id}
                onClick={() => setSelectedScrape(scrape)}
                className={`w-full text-left p-4 rounded-2xl border transition-all group ${
                  selectedScrape?.id === scrape.id
                    ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-indigo-200 hover:shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-900 truncate text-sm mb-1 group-hover:text-indigo-600 transition-colors">
                      {scrape.title}
                    </h3>
                    <p className="text-xs text-slate-400 truncate flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" />
                      {scrape.url}
                    </p>
                  </div>
                  <ChevronRight className={`w-4 h-4 transition-transform ${selectedScrape?.id === scrape.id ? 'rotate-90 text-indigo-600' : 'text-slate-300'}`} />
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-[10px] font-medium px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full">
                    {new Date(scrape.createdAt).toLocaleDateString()}
                  </span>
                  {scrape.folderId && (
                    <span className="text-[10px] font-medium px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded-full flex items-center gap-1">
                      <Folder className="w-2.5 h-2.5" />
                      {folders.find(f => f.id === scrape.folderId)?.name || 'Folder'}
                    </span>
                  )}
                </div>
              </motion.button>
            ))
          )}
        </div>

        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {selectedScrape ? (
              <motion.div
                key={selectedScrape.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="bg-white border border-slate-200 rounded-3xl shadow-lg overflow-hidden sticky top-24"
              >
                <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <div className="bg-indigo-100 p-2 rounded-xl">
                      <FileText className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-900 truncate max-w-[200px] sm:max-w-[400px]">{selectedScrape.title}</h2>
                      <a href={selectedScrape.url} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 hover:underline flex items-center gap-1">
                        {selectedScrape.url} <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative group/folder">
                      <button className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
                        <Folder className="w-5 h-5" />
                      </button>
                      <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl opacity-0 invisible group-hover/folder:opacity-100 group-hover/folder:visible transition-all z-10 p-2">
                        <p className="text-[10px] font-bold text-slate-400 uppercase px-2 py-1">Move to...</p>
                        <button
                          onClick={() => handleMoveToFolder(selectedScrape.id, null)}
                          className="w-full text-left px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 rounded-lg"
                        >
                          Uncategorized
                        </button>
                        {folders.map(f => (
                          <button
                            key={f.id}
                            onClick={() => handleMoveToFolder(selectedScrape.id, f.id)}
                            className="w-full text-left px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 rounded-lg truncate"
                          >
                            {f.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => handleExport(selectedScrape)}
                      className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                      title="Export .md"
                    >
                      <Download className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(selectedScrape.id)}
                      className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                      title="Delete"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-8 overflow-y-auto max-h-[500px] prose prose-slate max-w-none">
                  <ReactMarkdown>{selectedScrape.markdown}</ReactMarkdown>
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-100">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Wand2 className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        value={instruction}
                        onChange={(e) => setInstruction(e.target.value)}
                        placeholder="Ask Gemini to edit this saved markdown..."
                        className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                      />
                    </div>
                    <button
                      onClick={handleCustomize}
                      disabled={customizing || !instruction.trim()}
                      className="px-6 bg-slate-900 text-white rounded-xl font-medium hover:bg-slate-800 disabled:opacity-50 transition-all flex items-center gap-2"
                    >
                      {customizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      <span>Apply</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="h-[600px] bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-center p-8">
                <div className="bg-white p-4 rounded-2xl shadow-sm mb-4">
                  <FileText className="w-12 h-12 text-slate-300" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Select an item to preview</h3>
                <p className="text-sm text-slate-500 max-w-xs">Pick a saved scrape from the list to view its content and use Gemini tools.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
