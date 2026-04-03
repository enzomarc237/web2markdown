import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { User, db } from '../lib/firebase';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { motion } from 'motion/react';
import { Folder, FileText, ChevronLeft, ExternalLink, Bookmark } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function FolderView({ user }: { user: User | null }) {
  const { folderId } = useParams();
  const [folder, setFolder] = useState<any | null>(null);
  const [scrapes, setScrapes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !db || !folderId) return;

    const fetchFolder = async () => {
      const folderDoc = await getDoc(doc(db, 'folders', folderId));
      if (folderDoc.exists()) {
        setFolder({ id: folderDoc.id, ...folderDoc.data() });
      }
    };

    const q = query(
      collection(db, 'scrapes'),
      where('uid', '==', user.uid),
      where('folderId', '==', folderId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setScrapes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    fetchFolder();
    return () => unsubscribe();
  }, [user, folderId]);

  if (!folder && !loading) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-slate-900">Folder not found</h2>
        <Link to="/saved" className="text-indigo-600 hover:underline mt-4 inline-block">Back to Library</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Link to="/saved" className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
          <ChevronLeft className="w-6 h-6 text-slate-500" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="bg-indigo-100 p-3 rounded-2xl">
            <Folder className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{folder?.name || 'Loading...'}</h1>
            <p className="text-slate-500">{scrapes.length} items in this folder</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {scrapes.map((scrape) => (
          <motion.div
            key={scrape.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="bg-slate-50 p-2 rounded-xl group-hover:bg-indigo-50 transition-colors">
                <FileText className="w-5 h-5 text-slate-400 group-hover:text-indigo-600" />
              </div>
              <span className="text-[10px] font-medium text-slate-400">
                {new Date(scrape.createdAt).toLocaleDateString()}
              </span>
            </div>
            <h3 className="font-bold text-slate-900 mb-2 truncate">{scrape.title}</h3>
            <p className="text-xs text-slate-500 truncate mb-4 flex items-center gap-1">
              <ExternalLink className="w-3 h-3" />
              {scrape.url}
            </p>
            <Link
              to="/saved"
              className="w-full py-2 bg-slate-50 text-slate-600 rounded-xl text-sm font-medium hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2"
            >
              <Bookmark className="w-4 h-4" />
              <span>View in Library</span>
            </Link>
          </motion.div>
        ))}

        {scrapes.length === 0 && !loading && (
          <div className="col-span-full py-20 text-center bg-white border-2 border-dashed border-slate-200 rounded-3xl">
            <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Bookmark className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">This folder is empty</h3>
            <p className="text-sm text-slate-500 max-w-xs mx-auto">Move items from your library to this folder to organize them.</p>
            <Link to="/saved" className="mt-6 inline-block px-6 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-all">
              Go to Library
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
