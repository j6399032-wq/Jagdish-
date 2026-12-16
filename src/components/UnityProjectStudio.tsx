import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderOpen, Layers } from 'lucide-react';
import { ALL_UNITY_PROJECT_FILES, UNITY_REQUIRED_FOLDERS } from '../unity/unityProjectFiles';

export function UnityProjectStudio() {
  const [selectedPath, setSelectedPath] = useState(ALL_UNITY_PROJECT_FILES[0].path);
  const [filterCat, setFilterCat] = useState<'All' | 'Script' | 'Scene' | 'Prefab' | 'Config' | 'Docs'>('All');
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    if (filterCat === 'All') return ALL_UNITY_PROJECT_FILES;
    return ALL_UNITY_PROJECT_FILES.filter((f) => f.category === filterCat);
  }, [filterCat]);

  const activeFile = useMemo(
    () => ALL_UNITY_PROJECT_FILES.find((f) => f.path === selectedPath) ?? filteredFiles[0],
    [selectedPath, filteredFiles],
  );

  const handleCopy = () => {
    if (!activeFile) return;
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/70 pb-4">
        <div>
          <h3 className="font-display text-xl font-bold text-white">
            Unity 3D Project & C# Source Package
          </h3>
          <p className="text-sm text-slate-300 mt-0.5">
            Complete Unity 2022.3 LTS / Unity 6 project with {UNITY_REQUIRED_FOLDERS.length} folders, 23 C# scripts, 3 scenes, 20 vehicle prefabs, and Android APK/AAB build guide.
          </p>
        </div>
        <a
          href="/api/unity-project.zip"
          download="BharatTractorLife3D_UnityProject.zip"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Download Full Unity Project (.zip)
        </a>
      </div>

      <div className="rounded-lg border border-amber-500/35 bg-amber-950/35 px-4 py-3 text-xs text-amber-100 leading-relaxed">
        <strong>Android APK & AAB Note:</strong> This cloud web runtime runs the live 3D WebGL simulator & WebSocket server directly in your browser. To compile native <code>.apk</code> or <code>.aab</code> binaries, download the complete Unity C# project zip above and build in Unity Hub with Android Build Support (<code>SETUP_DOCUMENTATION.md</code> included).
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {(['All', 'Script', 'Scene', 'Prefab', 'Config', 'Docs'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCat(cat)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filterCat === cat
                ? 'bg-orange-500 text-slate-950 font-semibold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[360px] flex-1">
        <div className="lg:col-span-5 border border-slate-700/80 rounded-lg bg-slate-950/70 overflow-y-auto max-h-[420px] p-2">
          <div className="text-xs font-semibold text-slate-400 px-2 py-1.5 flex items-center gap-1.5">
            <FolderOpen className="w-3.5 h-3.5 text-emerald-400" />
            Unity Project Explorer ({filteredFiles.length} files)
          </div>
          <div className="flex flex-col gap-0.5">
            {filteredFiles.map((file) => (
              <button
                key={file.path}
                onClick={() => setSelectedPath(file.path)}
                className={`text-left px-2.5 py-2 rounded-md text-xs font-mono-tech flex items-center gap-2 transition-colors ${
                  activeFile?.path === file.path
                    ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-300 hover:bg-slate-800/80'
                }`}
              >
                {file.category === 'Script' ? (
                  <FileCode2 className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                ) : (
                  <Layers className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                )}
                <span className="truncate">{file.path}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 border border-slate-700/80 rounded-lg bg-[#090d12] flex flex-col max-h-[420px]">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800 bg-slate-900/80">
            <span className="text-xs font-mono-tech text-slate-300 truncate">
              {activeFile?.path}
            </span>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition-colors shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="p-3 text-xs font-mono-tech text-slate-200 overflow-auto flex-1 leading-relaxed whitespace-pre">
            {activeFile?.content}
          </pre>
        </div>
      </div>
    </div>
  );
}
