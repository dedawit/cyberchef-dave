import { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  Play,
  Zap,
  Server,
  Sun,
  Moon,
  Command,
  Plus,
  X,
  BookmarkPlus,
  Download,
} from 'lucide-react';
import { OPERATION_MAP } from './engine/registry';
import { runRecipePipeline } from './engine/runner';
import { MagicDetectedStep } from './engine/magic';
import {
  OperationArgDefinition,
  OperationDefinition,
  PipelineRunResult,
  PresetRecipe,
  RecipeStep,
  StepExecutionSnapshot,
} from './types/engine';
import { Sidebar } from './components/Sidebar';
import { RecipePipeline } from './components/RecipePipeline';
import { Workbench } from './components/Workbench';
import { CommandPalette, SavedRecipeItem } from './components/CommandPalette';

interface WorkspaceTab {
  id: string;
  title: string;
  input: string;
  recipe: RecipeStep[];
  inspectedStepId: string | null;
  runResult: PipelineRunResult;
}

function createDefaultTab(index: number): WorkspaceTab {
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `Workspace ${index}`,
    input: '',
    recipe: [
      {
        id: `step-0-${Date.now()}`,
        operationId: 'from_base64',
        enabled: true,
        args: {},
      },
    ],
    inspectedStepId: null,
    runResult: {
      finalOutput: '',
      totalDurationMs: 0,
      steps: [],
    },
  };
}

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('cyberchef_dave_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('cyberchef_dave_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const [tabs, setTabs] = useState<WorkspaceTab[]>(() => [createDefaultTab(1)]);
  const [activeTabId, setActiveTabId] = useState<string>(() => '');
  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  useEffect(() => {
    if (!activeTabId && tabs[0]) {
      setActiveTabId(tabs[0].id);
    }
  }, [activeTabId, tabs]);

  const [autoBake, setAutoBake] = useState<boolean>(true);
  const [isPaletteOpen, setIsPaletteOpen] = useState<boolean>(false);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('cyberchef_dave_favorites');
      return saved
        ? JSON.parse(saved)
        : ['to_base64', 'from_base64', 'jwt_decode', 'crypto_hash', 'aes_encrypt'];
    } catch {
      return ['to_base64', 'from_base64', 'jwt_decode', 'crypto_hash'];
    }
  });

  const [savedRecipes, setSavedRecipes] = useState<SavedRecipeItem[]>(() => {
    try {
      const saved = localStorage.getItem('cyberchef_dave_saved_recipes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [nodeStatus, setNodeStatus] = useState<{ online: boolean; version?: string }>({
    online: false,
  });

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const checkBackend = async () => {
      for (const base of ['', 'http://127.0.0.1:3001']) {
        try {
          const r = await fetch(`${base}/api/health`);
          if (r.ok) {
            const data = await r.json();
            if (data?.status === 'ok') {
              setNodeStatus({ online: true, version: data.nodeVersion });
              return;
            }
          }
        } catch {
          // try fallback
        }
      }
      setNodeStatus({ online: false });
    };
    checkBackend();
  }, []);

  const updateActiveTab = useCallback(
    (updater: (tab: WorkspaceTab) => WorkspaceTab) => {
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTab.id ? updater(t) : t))
      );
    },
    [activeTab.id]
  );

  const executeBake = useCallback(
    async (tabId: string, currentInput: string, currentRecipe: RecipeStep[]) => {
      setIsRunning(true);
      try {
        const res = await runRecipePipeline(currentInput, currentRecipe);
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, runResult: res } : t))
        );
      } finally {
        setIsRunning(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!autoBake || !activeTab) return;
    const timer = setTimeout(() => {
      executeBake(activeTab.id, activeTab.input, activeTab.recipe);
    }, 60);
    return () => clearTimeout(timer);
  }, [activeTab?.id, activeTab?.input, activeTab?.recipe, autoBake, executeBake]);

  const handleToggleFavorite = (opId: string) => {
    setFavorites((prev: string[]) => {
      const next = prev.includes(opId)
        ? prev.filter((id: string) => id !== opId)
        : [...prev, opId];
      try {
        localStorage.setItem('cyberchef_dave_favorites', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleAddOperation = (op: OperationDefinition) => {
    const defaultArgs: Record<string, any> = {};
    op.args.forEach((a: OperationArgDefinition) => {
      defaultArgs[a.name] = a.defaultValue;
    });
    const newStep: RecipeStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      operationId: op.id,
      enabled: true,
      args: defaultArgs,
    };
    updateActiveTab((t) => ({ ...t, recipe: [...t.recipe, newStep] }));
  };

  const handleLoadPreset = (preset: PresetRecipe) => {
    updateActiveTab((t) => ({
      ...t,
      title: preset.name.slice(0, 22),
      inspectedStepId: null,
      input: preset.sampleInput,
      recipe: preset.steps.map((s, idx) => {
        const def = OPERATION_MAP.get(s.operationId);
        const defaultArgs: Record<string, any> = {};
        def?.args.forEach((a: OperationArgDefinition) => {
          defaultArgs[a.name] = a.defaultValue;
        });
        return {
          id: `step-${idx}-${Date.now()}`,
          operationId: s.operationId,
          enabled: true,
          args: { ...defaultArgs, ...(s.args || {}) },
        };
      }),
    }));
  };

  const handleApplyMagicChain = (detectedSteps: MagicDetectedStep[]) => {
    updateActiveTab((t) => ({
      ...t,
      inspectedStepId: null,
      recipe: detectedSteps.map((s, idx) => {
        const def = OPERATION_MAP.get(s.operationId);
        const defaultArgs: Record<string, any> = {};
        def?.args.forEach((a: OperationArgDefinition) => {
          defaultArgs[a.name] = a.defaultValue;
        });
        return {
          id: `magic-${idx}-${Date.now()}`,
          operationId: s.operationId,
          enabled: true,
          args: { ...defaultArgs, ...s.args },
        };
      }),
    }));
  };

  const handleSaveCurrentRecipe = () => {
    if (activeTab.recipe.length === 0) return;
    const name = window.prompt('Enter a name for this saved recipe:', activeTab.title);
    if (!name || !name.trim()) return;
    const item: SavedRecipeItem = {
      id: `saved-${Date.now()}`,
      name: name.trim(),
      createdAt: new Date().toISOString(),
      steps: activeTab.recipe.map((s) => ({
        operationId: s.operationId,
        args: s.args,
      })),
    };
    setSavedRecipes((prev) => {
      const next = [item, ...prev];
      try {
        localStorage.setItem('cyberchef_dave_saved_recipes', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleLoadSavedRecipe = (saved: SavedRecipeItem) => {
    updateActiveTab((t) => ({
      ...t,
      title: saved.name.slice(0, 22),
      inspectedStepId: null,
      recipe: saved.steps.map((s, idx) => ({
        id: `step-${idx}-${Date.now()}`,
        operationId: s.operationId,
        enabled: true,
        args: { ...s.args },
      })),
    }));
  };

  const handleExportRecipeJson = () => {
    const payload = JSON.stringify(
      {
        name: activeTab.title,
        steps: activeTab.recipe.map((s) => ({
          operationId: s.operationId,
          enabled: s.enabled,
          args: s.args,
        })),
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTab.title.toLowerCase().replace(/\s+/g, '-')}-recipe.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddTab = () => {
    const newTab = createDefaultTab(tabs.length + 1);
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
  };

  const handleCloseTab = (tabId: string) => {
    if (tabs.length === 1) return;
    setTabs((prev) => {
      const filtered = prev.filter((t) => t.id !== tabId);
      if (activeTabId === tabId && filtered.length > 0) {
        setActiveTabId(filtered[0].id);
      }
      return filtered;
    });
  };

  const inspectedSnapshot =
    activeTab.runResult.steps.find(
      (s: StepExecutionSnapshot) => s.stepId === activeTab.inspectedStepId
    ) || null;

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Studio Navigation Bar */}
      <header className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0 gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-md shadow-cyan-500/20">
            <Shield className="w-4 h-4 text-slate-950 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-white">CyberChef-Dave</h1>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                Phase 3 Studio
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Magic Chain Detector · Forensics · Step-by-Step Inspector · Node.js Engine
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsPaletteOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-xs text-slate-200 transition"
            title="Open Command Palette (Ctrl+K / Cmd+K)"
          >
            <Command className="w-3.5 h-3.5 text-cyan-400" />
            <span>Command Palette</span>
            <span className="text-[10px] font-mono px-1 rounded bg-slate-800 text-slate-400">
              Ctrl+K
            </span>
          </button>

          <button
            type="button"
            onClick={handleSaveCurrentRecipe}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:bg-slate-800 text-xs text-slate-200 transition"
            title="Save current recipe locally"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Save Recipe</span>
          </button>

          <button
            type="button"
            onClick={handleExportRecipeJson}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:bg-slate-800 text-xs text-slate-200 transition"
            title="Export Recipe as JSON"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${
              nodeStatus.online
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>
              {nodeStatus.online
                ? `Node.js (${nodeStatus.version})`
                : 'Client-Only'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:bg-slate-800 text-xs text-slate-200 transition"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-cyan-400" />
            )}
          </button>

          <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer text-xs text-slate-200">
            <input
              type="checkbox"
              checked={autoBake}
              onChange={(e) => setAutoBake(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-0"
            />
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            <span>Auto-Bake</span>
          </label>

          <button
            type="button"
            onClick={() => executeBake(activeTab.id, activeTab.input, activeTab.recipe)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs shadow-sm shadow-cyan-500/20 transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Bake</span>
          </button>
        </div>
      </header>

      {/* Multi-Tab Workspace Strip */}
      <div className="px-3 py-1 bg-slate-950 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              onClick={() => setActiveTabId(tab.id)}
              className={`group flex items-center gap-2 px-3 py-1 rounded-md text-xs cursor-pointer transition border ${
                isActive
                  ? 'bg-slate-800 text-cyan-300 border-cyan-500/40 font-medium'
                  : 'bg-slate-900/50 text-slate-400 border-transparent hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <span className="truncate max-w-[160px]">{tab.title}</span>
              {tabs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseTab(tab.id);
                  }}
                  className="p-0.5 rounded hover:bg-slate-700 text-slate-500 hover:text-rose-400"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={handleAddTab}
          className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-slate-400 hover:text-cyan-300 hover:bg-slate-900 transition"
          title="New Workspace Tab"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Tab</span>
        </button>
      </div>

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          onAddOperation={handleAddOperation}
          onLoadPreset={handleLoadPreset}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
        />

        <RecipePipeline
          recipe={activeTab.recipe}
          snapshots={activeTab.runResult.steps}
          inspectedStepId={activeTab.inspectedStepId}
          onSelectInspectStep={(stepId) =>
            updateActiveTab((t) => ({ ...t, inspectedStepId: stepId }))
          }
          onUpdateStepArgs={(stepId, argName, value) =>
            updateActiveTab((t) => ({
              ...t,
              recipe: t.recipe.map((s) =>
                s.id === stepId ? { ...s, args: { ...s.args, [argName]: value } } : s
              ),
            }))
          }
          onToggleStepEnabled={(stepId) =>
            updateActiveTab((t) => ({
              ...t,
              recipe: t.recipe.map((s) =>
                s.id === stepId ? { ...s, enabled: !s.enabled } : s
              ),
            }))
          }
          onToggleStepBreakpoint={(stepId) =>
            updateActiveTab((t) => ({
              ...t,
              recipe: t.recipe.map((s) =>
                s.id === stepId ? { ...s, breakpoint: !s.breakpoint } : s
              ),
            }))
          }
          onMoveStep={(index, direction) =>
            updateActiveTab((t) => {
              const target = index + direction;
              if (target < 0 || target >= t.recipe.length) return t;
              const copy = [...t.recipe];
              const [item] = copy.splice(index, 1);
              copy.splice(target, 0, item);
              return { ...t, recipe: copy };
            })
          }
          onRemoveStep={(stepId) =>
            updateActiveTab((t) => ({
              ...t,
              inspectedStepId: t.inspectedStepId === stepId ? null : t.inspectedStepId,
              recipe: t.recipe.filter((s) => s.id !== stepId),
            }))
          }
          onClearRecipe={() =>
            updateActiveTab((t) => ({ ...t, inspectedStepId: null, recipe: [] }))
          }
        />

        <Workbench
          input={activeTab.input}
          onChangeInput={(val) => updateActiveTab((t) => ({ ...t, input: val }))}
          finalOutput={activeTab.runResult.finalOutput}
          inspectedStep={inspectedSnapshot}
          onClearInspectedStep={() =>
            updateActiveTab((t) => ({ ...t, inspectedStepId: null }))
          }
          totalDurationMs={activeTab.runResult.totalDurationMs}
          isRunning={isRunning}
          activeError={activeTab.runResult.activeError}
          currentOperationIds={activeTab.recipe.map((s) => s.operationId)}
          onApplyMagicChain={handleApplyMagicChain}
        />
      </div>

      {/* Ctrl+K Command Palette Modal */}
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onAddOperation={handleAddOperation}
        onLoadPreset={handleLoadPreset}
        savedRecipes={savedRecipes}
        onLoadSavedRecipe={handleLoadSavedRecipe}
        onClearRecipe={() =>
          updateActiveTab((t) => ({ ...t, inspectedStepId: null, recipe: [] }))
        }
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />
    </div>
  );
}

export default App;
