import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Download, Upload, Eye, Edit2, FileDown, Sun, Moon, FileText, Columns, ArrowLeft,
  CheckCircle2, AlertTriangle, X,
} from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import type { ResumeData } from './types/resume';
import {
  loadResumes,
  saveResume,
  deleteResume,
  loadTheme,
  saveTheme,
  generateId,
  type SavedResume,
} from './services/storage';
import { createBlankResume, downloadJson, parseResumeJson } from './services/resumeIO';
import { extractPdfText, parsePdfResumeText } from './services/pdfParser';
import PersonalInfoForm from './components/forms/PersonalInfoForm';
import ProfilesForm from './components/forms/ProfilesForm';
import EducationForm from './components/forms/EducationForm';
import ExperienceForm from './components/forms/ExperienceForm';
import ProjectsForm from './components/forms/ProjectsForm';
import SkillsForm from './components/forms/SkillsForm';
import InterestsForm from './components/forms/InterestsForm';
import AdditionalInfoForm from './components/forms/AdditionalInfoForm';
import DesignForm from './components/forms/DesignForm';
import ResumePreview from './components/ResumePreview';
import HomePage from './components/HomePage';

const blankResume: ResumeData = createBlankResume();

type AppScreen = 'home' | 'editor';

function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [activeResumeId, setActiveResumeId] = useState<string | null>(null);
  const [resumeData, setResumeData] = useState<ResumeData>(blankResume);
  const [resumes, setResumes] = useState<SavedResume[]>(() => loadResumes());

  const [viewMode, setViewMode] = useState<'edit' | 'preview' | 'split'>('split');
  const [isDarkMode, setIsDarkMode] = useState(() => loadTheme() !== 'light');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [showUploadMenu, setShowUploadMenu] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  const fileInputRefJSON = useRef<HTMLInputElement>(null);
  const fileInputRefPDF = useRef<HTMLInputElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(1);

  const closeMenus = useCallback(() => { setShowUploadMenu(false); setShowDownloadMenu(false); }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenus();
    };
    document.addEventListener('click', closeMenus);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', closeMenus);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeMenus]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    saveTheme(isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), notice.tone === 'error' ? 8000 : 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: resumeData.header.fullName
      ? `${resumeData.header.fullName.replace(/\s+/g, '_')}_Resume`
      : 'Resume',
  });

  // The A4 page is authored at 800 px, so the preview scales to whatever width
  // the panel actually has — including when a sidebar collapses, not only on
  // window resize. Padding is subtracted so the page never overflows the panel.
  useEffect(() => {
    const container = previewContainerRef.current;
    if (!container) return undefined;

    const measure = () => {
      const styles = window.getComputedStyle(container);
      const padding = parseFloat(styles.paddingLeft || '0') + parseFloat(styles.paddingRight || '0');
      const available = container.clientWidth - padding;
      if (available > 0) setPreviewScale(Math.min(available / 800, 1));
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [viewMode, screen]);

  // ─── Persistence ────────────────────────────────────────────────────────────
  const persistResume = useCallback((data: ResumeData, id: string) => {
    const entry: SavedResume = {
      id,
      name: data.header.fullName || 'Untitled',
      updatedAt: new Date().toISOString(),
      data,
    };
    if (!saveResume(entry)) {
      setNotice({
        tone: 'error',
        text: 'This browser could not save your resume (storage blocked or full). Export a JSON backup so you do not lose it.',
      });
    }
    setResumes(loadResumes());
  }, []);

  const handleResumeDataChange = (data: ResumeData) => setResumeData(data);

  // Autosave is debounced so keystrokes stay cheap even with a large resume, and
  // flushed on hide/unload so nothing is lost inside the debounce window.
  const latestRef = useRef<{ id: string | null; data: ResumeData }>({ id: null, data: blankResume });

  useEffect(() => {
    latestRef.current = { id: activeResumeId, data: resumeData };
  }, [activeResumeId, resumeData]);

  useEffect(() => {
    if (screen !== 'editor' || !activeResumeId || resumeData === blankResume) return undefined;
    const timer = window.setTimeout(() => persistResume(resumeData, activeResumeId), 400);
    return () => window.clearTimeout(timer);
  }, [screen, activeResumeId, resumeData, persistResume]);

  useEffect(() => {
    const flush = () => {
      const { id, data } = latestRef.current;
      if (!id || data === blankResume) return;
      saveResume({ id, name: data.header.fullName || 'Untitled', updatedAt: new Date().toISOString(), data });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // ─── Navigation ─────────────────────────────────────────────────────────────
  const openNewResume = () => {
    const id = generateId();
    setActiveResumeId(id);
    setResumeData(blankResume);
    setScreen('editor');
  };

  const openResume = (id: string) => {
    const found = loadResumes().find(r => r.id === id);
    if (found) {
      setActiveResumeId(id);
      setResumeData(found.data);
      setScreen('editor');
    }
  };

  const handleDelete = (id: string) => {
    deleteResume(id);
    setResumes(loadResumes());
  };

  const goHome = () => {
    // Save immediately instead of waiting for the debounce timer.
    if (activeResumeId && resumeData !== blankResume) persistResume(resumeData, activeResumeId);
    setScreen('home');
  };

  // ─── Import / Export ────────────────────────────────────────────────────────
  const handleExportJSON = () => {
    downloadJson(resumeData);
    setNotice({ tone: 'success', text: 'JSON backup downloaded.' });
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset immediately so picking the same file twice still fires onChange.
    if (fileInputRefJSON.current) fileInputRefJSON.current.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const result = ev.target?.result;
        if (typeof result !== 'string') throw new Error('The file could not be read as text.');
        const importedData = parseResumeJson(result, generateId);
        const id = generateId();
        setActiveResumeId(id);
        setResumeData(importedData);
        persistResume(importedData, id);
        setScreen('editor');
        setNotice({ tone: 'success', text: 'Backup restored. Review the sections, then export when ready.' });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setNotice({ tone: 'error', text: `Could not restore that backup. ${message}` });
      }
    };
    reader.onerror = () => setNotice({ tone: 'error', text: 'That file could not be read. Try exporting it again.' });
    reader.readAsText(file);
  };

  const handleImportPDF = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRefPDF.current) fileInputRefPDF.current.value = '';
    if (!file) return;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const fullText = await extractPdfText(arrayBuffer);
      const newData = parsePdfResumeText(fullText);

      const id = generateId();
      setActiveResumeId(id);
      setResumeData(newData);
      persistResume(newData, id);
      setScreen('editor');
      setNotice({ tone: 'success', text: 'PDF parsed. Review and refine the imported details before exporting.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('PDF parse error:', err);
      if (/image-only|No text content found/i.test(message)) {
        setNotice({
          tone: 'error',
          text: 'That PDF looks like an image-only scan. Import a text-based PDF, or type the details manually.',
        });
      } else {
        setNotice({ tone: 'error', text: `Could not read that PDF. ${message || 'Unknown error'}` });
      }
    }
  };


  // ─── ViewToggleGroup ─────────────────────────────────────────────────────────
  const ViewToggleGroup = () => (
    <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg shrink-0 border border-zinc-200 dark:border-zinc-700/50">
      <button
        onClick={() => setViewMode('edit')}
        aria-pressed={viewMode === 'edit'}
        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${viewMode === 'edit' ? 'bg-white dark:bg-zinc-600 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'}`}
      >
        <Edit2 className="w-3.5 h-3.5" /> Edit
      </button>
      <button
        onClick={() => setViewMode('preview')}
        aria-pressed={viewMode === 'preview'}
        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${viewMode === 'preview' ? 'bg-white dark:bg-zinc-600 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'}`}
      >
        <Eye className="w-3.5 h-3.5" /> Preview
      </button>
      <button
        onClick={() => setViewMode('split')}
        aria-pressed={viewMode === 'split'}
        className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${viewMode === 'split' ? 'bg-white dark:bg-zinc-600 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'}`}
      >
        <Columns className="w-3.5 h-3.5" /> Split
      </button>
    </div>
  );

  // ─── Notifications ───────────────────────────────────────────────────────────
  const Notice = () =>
    notice ? (
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4 print:hidden">
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-auto flex w-full max-w-md items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg ${
            notice.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950 dark:text-red-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950 dark:text-emerald-200'
          }`}
        >
          {notice.tone === 'error' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <p className="flex-1 leading-snug">{notice.text}</p>
          <button
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 transition-colors hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    ) : null;

  // ─── HOME PAGE ───────────────────────────────────────────────────────────────
  if (screen === 'home') {
    return (
      <>
        <input type="file" accept=".json" ref={fileInputRefJSON} onChange={handleImportJSON} className="hidden" />
        <input type="file" accept=".pdf" ref={fileInputRefPDF} onChange={handleImportPDF} className="hidden" />
        <HomePage
          resumes={resumes}
          isDarkMode={isDarkMode}
          onToggleDark={() => setIsDarkMode(d => !d)}
          onCreate={openNewResume}
          onImportJSON={() => fileInputRefJSON.current?.click()}
          onImportPDF={() => fileInputRefPDF.current?.click()}
          onOpen={openResume}
          onDelete={handleDelete}
        />
        <Notice />
      </>
    );
  }

  // ─── EDITOR ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col font-sans transition-colors duration-200 overflow-x-hidden">

      <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-3 py-3 sm:px-6 lg:px-8 flex justify-between items-center gap-2 sticky top-0 z-30 transition-colors duration-200">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={goHome}
            aria-label="Back to your resumes"
            className="flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">Home</span>
          </button>
          <span className="text-zinc-300 dark:text-zinc-700">|</span>
          <h1 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50 truncate max-w-[120px] sm:max-w-[300px]">
            {resumeData.header.fullName || 'New Resume'}
          </h1>
        </div>

        <div className="flex gap-2 sm:gap-3 items-center">
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors mr-1 sm:mr-3"
            aria-label="Toggle Dark Mode"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <input type="file" accept=".json" ref={fileInputRefJSON} onChange={handleImportJSON} className="hidden" />
          <input type="file" accept=".pdf" ref={fileInputRefPDF} onChange={handleImportPDF} className="hidden" />

          {/* Upload Menu */}
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => { setShowUploadMenu(!showUploadMenu); setShowDownloadMenu(false); }}
              aria-label="Import a resume"
              aria-haspopup="true"
              aria-expanded={showUploadMenu}
              className="flex items-center gap-1.5 px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors border border-zinc-200 dark:border-zinc-800 shadow-sm"
            >
              <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Upload</span>
            </button>
            {showUploadMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-lg overflow-hidden flex flex-col z-50">
                <button onClick={() => { fileInputRefJSON.current?.click(); setShowUploadMenu(false); }} className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-left text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <FileText className="w-4 h-4 text-zinc-400" /> Import JSON
                </button>
                <div className="h-px bg-zinc-100 dark:bg-zinc-800 w-full" />
                <button onClick={() => { fileInputRefPDF.current?.click(); setShowUploadMenu(false); }} className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-left text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <FileText className="w-4 h-4 text-zinc-400" /> Import PDF
                </button>
              </div>
            )}
          </div>

          {/* Download Menu */}
          <div className="relative ml-1 sm:ml-2" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => { setShowDownloadMenu(!showDownloadMenu); setShowUploadMenu(false); }}
              aria-label="Export your resume"
              aria-haspopup="true"
              aria-expanded={showDownloadMenu}
              className="flex items-center gap-1.5 px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 rounded-lg transition-colors shadow-sm"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Download</span>
            </button>
            {showDownloadMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-lg overflow-hidden flex flex-col z-50">
                <button onClick={() => { handleExportJSON(); setShowDownloadMenu(false); }} className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-left text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <FileText className="w-4 h-4 text-zinc-400" /> Export JSON
                </button>
                <div className="h-px bg-zinc-100 dark:bg-zinc-800 w-full" />
                <button onClick={() => { handlePrint(); setShowDownloadMenu(false); }} className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-left text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <FileDown className="w-4 h-4 text-zinc-400" /> Export PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Main Editor Layout */}
      <main className={`flex-1 flex overflow-hidden relative ${viewMode === 'split' ? 'flex-col lg:flex-row' : 'flex-col'}`}>

        {/* Edit Panel */}
        <div id="edit-panel" className={`w-full ${viewMode === 'split' ? 'lg:w-[50%] xl:w-[45%] lg:border-r border-b lg:border-b-0' : 'flex-1'} border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0c0c0e] overflow-y-auto transition-colors duration-200 ${viewMode === 'edit' || viewMode === 'split' ? 'block' : 'hidden'}`}>
          <div className="p-4 sm:p-6 lg:p-8 space-y-8 pb-32 max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Resume Details</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Fill in your information to generate a professional resume.</p>
              </div>
              <ViewToggleGroup />
            </div>

            <div className="space-y-6">
              <DesignForm templateId={resumeData.templateId} accentColor={resumeData.accentColor} onChange={(field, value) => handleResumeDataChange({ ...resumeData, [field]: value })} />
              <PersonalInfoForm data={resumeData.header} onChange={(header) => handleResumeDataChange({ ...resumeData, header })} />
              <ProfilesForm data={resumeData.profiles || []} onChange={(profiles) => handleResumeDataChange({ ...resumeData, profiles })} />
              <AdditionalInfoForm summary={resumeData.summary} certifications={resumeData.certifications} languages={resumeData.languages} onChange={(field, value) => handleResumeDataChange({ ...resumeData, [field]: value })} />
              <ExperienceForm data={resumeData.experience} onChange={(experience) => handleResumeDataChange({ ...resumeData, experience })} />
              <ProjectsForm data={resumeData.projects || []} onChange={(projects) => handleResumeDataChange({ ...resumeData, projects })} />
              <EducationForm data={resumeData.education} onChange={(education) => handleResumeDataChange({ ...resumeData, education })} />
              <SkillsForm data={resumeData.skills} onChange={(skills) => handleResumeDataChange({ ...resumeData, skills })} />
              <InterestsForm data={resumeData.interests || []} onChange={(interests) => handleResumeDataChange({ ...resumeData, interests })} />
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        <div id="preview-panel" className={`w-full ${viewMode === 'split' ? 'lg:w-[50%] xl:w-[55%]' : 'flex-1'} bg-zinc-100 dark:bg-zinc-950 overflow-y-auto transition-colors duration-200 ${viewMode === 'preview' || viewMode === 'split' ? 'block' : 'hidden'}`}>
          <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6 lg:space-y-8 pb-32 flex flex-col" ref={previewContainerRef}>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Live Preview</h2>
              </div>
            </div>

            {/* A4 Preview */}
            <div
              style={{
                width: '100%',
                height: `${1131 * previewScale}px`,
                position: 'relative',
                flexShrink: 0,
              }}
            >
              <div
                className="bg-white rounded-sm shadow-xl border border-zinc-200 dark:border-zinc-800"
                style={{
                  width: '800px',
                  height: '1131px',
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                  position: 'absolute',
                  top: 0,
                  left: '50%',
                  marginLeft: `-${800 * previewScale / 2}px`,
                }}
              >
                <ResumePreview ref={printRef} data={resumeData} scale={1} />
              </div>
            </div>

          </div>
        </div>
      </main>

      <Notice />
    </div>
  );
}

export default App;
