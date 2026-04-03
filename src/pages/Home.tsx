import { useState } from 'react';
import { User, db } from '../lib/firebase';
import { scrapeUrlToMarkdown, customizeMarkdown, fastSummary } from '../lib/gemini';
import { collection, addDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Loader2, Save, Download, Sparkles, FileText, Wand2, Zap, Bookmark } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function Home({ user }: { user: User | null }) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ title: string; markdown: string } | null>(null);
  const [customizing, setCustomizing] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [summary, setSummary] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleScrape = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setResult(null);
    setSummary(null);
    try {
      const data = await scrapeUrlToMarkdown(url.trim());
      setResult(data);
    } catch (error) {
      console.error('Scraping error:', error);
      alert('Failed to scrape the URL. Please check the URL and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomize = async () => {
    if (!result || !instruction.trim()) return;

    setCustomizing(true);
    try {
      const updatedMarkdown = await customizeMarkdown(result.markdown, instruction);
      setResult({ ...result, markdown: updatedMarkdown });
      setInstruction('');
    } catch (error) {
      console.error('Customization error:', error);
    } finally {
      setCustomizing(false);
    }
  };

  const handleSummary = async () => {
    if (!result) return;

    setLoading(true);
    try {
      const data = await fastSummary(result.markdown);
      setSummary(data);
    } catch (error) {
      console.error('Summary error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !db || !result) {
      if (!user) alert('Please sign in to save your markdown.');
      return;
    }

    setSaving(true);
    try {
      await addDoc(collection(db, 'scrapes'), {
        uid: user.uid,
        url,
        title: result.title,
        markdown: result.markdown,
        createdAt: Date.now(),
      });
      alert('Saved successfully!');
    } catch (error) {
      console.error('Save error:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    if (!result) return;
    const blob = new Blob([result.markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Turn any website into <span className="text-indigo-600">Markdown</span>
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          Paste a URL below and let Gemini extract the content, format it perfectly, and organize it for you.
        </p>
      </div>

      <form onSubmit={handleScrape} className="relative">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
          </div>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/article"
            required
            className="w-full pl-12 pr-32 py-4 bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all text-lg shadow-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="absolute right-2 top-2 bottom-2 px-6 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
            <span>Scrape</span>
          </button>
        </div>
      </form>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-3xl shadow-xl overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-100 p-2 rounded-xl">
                  <FileText className="w-5 h-5 text-indigo-600" />
                </div>
                <h2 className="font-bold text-slate-900 truncate max-w-[300px]">{result.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSummary}
                  className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                  title="Quick Summary"
                >
                  <Zap className="w-5 h-5" />
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="p-2 text-slate-500 hover:text-green-600 hover:bg-green-50 rounded-xl transition-all"
                  title="Save to Library"
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                </button>
                <button
                  onClick={handleExport}
                  className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                  title="Export .md"
                >
                  <Download className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 h-[600px]">
              <div className="p-6 overflow-y-auto bg-slate-50/30 font-mono text-sm text-slate-700">
                <pre className="whitespace-pre-wrap">{result.markdown}</pre>
              </div>
              <div className="p-6 overflow-y-auto prose prose-slate max-w-none">
                <ReactMarkdown>{result.markdown}</ReactMarkdown>
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-4">
              {summary && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl text-indigo-900 text-sm"
                >
                  <div className="flex items-center gap-2 mb-2 font-bold">
                    <Zap className="w-4 h-4" />
                    <span>Quick Summary</span>
                  </div>
                  <ReactMarkdown>{summary}</ReactMarkdown>
                </motion.div>
              )}

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Wand2 className="w-4 h-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={instruction}
                    onChange={(e) => setInstruction(e.target.value)}
                    placeholder="Ask Gemini to edit (e.g., 'Summarize this', 'Remove links', 'Translate to French')"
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
        )}
      </AnimatePresence>

      {!result && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8">
          {[
            { icon: Zap, title: 'Instant Conversion', desc: 'Convert complex web pages into clean markdown in seconds.' },
            { icon: Wand2, title: 'AI Customization', desc: 'Use Gemini to reformat, summarize, or translate your content.' },
            { icon: Bookmark, title: 'Smart Organization', desc: 'Save and categorize your scrapes into folders for easy access.' },
          ].map((feature, i) => (
            <div key={i} className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
              <div className="bg-indigo-50 w-10 h-10 rounded-xl flex items-center justify-center mb-4">
                <feature.icon className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="font-bold text-slate-900 mb-2">{feature.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
