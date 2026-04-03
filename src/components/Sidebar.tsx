import { NavLink } from 'react-router-dom';
import { Home, Bookmark, Folder, Settings, Plus, FolderPlus, Trash2 } from 'lucide-react';
import { User, db } from '../lib/firebase';
import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Sidebar({ user }: { user: User | null }) {
  const [folders, setFolders] = useState<{ id: string; name: string }[]>([]);
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  useEffect(() => {
    if (!user || !db) {
      setFolders([]);
      return;
    }

    const q = query(collection(db, 'folders'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setFolders(snapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name })));
    });

    return () => unsubscribe();
  }, [user]);

  const handleAddFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !db || !newFolderName.trim()) return;

    try {
      await addDoc(collection(db, 'folders'), {
        name: newFolderName.trim(),
        uid: user.uid,
        createdAt: Date.now()
      });
      setNewFolderName('');
      setIsAddingFolder(false);
    } catch (error) {
      console.error('Error adding folder:', error);
    }
  };

  const handleDeleteFolder = async (e: React.MouseEvent, folderId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!db) return;

    if (window.confirm('Are you sure you want to delete this folder? Saved items will remain but will be uncategorized.')) {
      try {
        await deleteDoc(doc(db, 'folders', folderId));
      } catch (error) {
        console.error('Error deleting folder:', error);
      }
    }
  };

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/saved', icon: Bookmark, label: 'Saved Items' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-full hidden md:flex">
      <div className="p-4 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm font-medium",
                isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )
            }
          >
            <item.icon className="w-4 h-4" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between mb-4 px-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Folders</span>
          <button
            onClick={() => setIsAddingFolder(!isAddingFolder)}
            className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
        </div>

        <AnimatePresence>
          {isAddingFolder && (
            <motion.form
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              onSubmit={handleAddFolder}
              className="mb-4 px-3"
            >
              <input
                autoFocus
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </motion.form>
          )}
        </AnimatePresence>

        <div className="space-y-1">
          {folders.map((folder) => (
            <NavLink
              key={folder.id}
              to={`/folder/${folder.id}`}
              className={({ isActive }) =>
                cn(
                  "group flex items-center justify-between px-3 py-2 rounded-lg transition-colors text-sm font-medium",
                  isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )
              }
            >
              <div className="flex items-center gap-3">
                <Folder className="w-4 h-4" />
                <span className="truncate max-w-[120px]">{folder.name}</span>
              </div>
              <button
                onClick={(e) => handleDeleteFolder(e, folder.id)}
                className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 rounded transition-all"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </NavLink>
          ))}
          {folders.length === 0 && !isAddingFolder && (
            <p className="text-xs text-slate-400 px-3 italic">No folders yet</p>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-slate-100">
        <div className="bg-slate-50 rounded-xl p-3">
          <p className="text-xs font-medium text-slate-900 mb-1">Pro Tip</p>
          <p className="text-[10px] text-slate-500 leading-relaxed">
            Use Gemini to summarize or reformat your saved markdown files.
          </p>
        </div>
      </div>
    </aside>
  );
}
