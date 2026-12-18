import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Plus, Sparkles, Bookmark, Sun, Moon, Trash2, X } from 'lucide-react';
import { ALL_OPERATIONS, PRESET_RECIPES } from '../engine/registry';
import { OperationDefinition, PresetRecipe, RecipeStep } from '../types/engine';

export interface SavedRecipeItem {
  id: string;
  name: string;
  createdAt: string;
  steps: Array<{ operationId: string; args: Record<string, any> }>;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onAddOperation: (op: OperationDefinition) => void;
  onLoadPreset: (preset: PresetRecipe) => void;
  savedRecipes: SavedRecipeItem[];
  onLoadSavedRecipe: (saved: SavedRecipeItem) => void;
  onClearRecipe: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

interface PaletteAction {
  id: string;
  label: string;
  subtitle: string;
  badge: string;
  kind: 'op' | 'preset' | 'saved' | 'command';
  run: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  onAddOperation,
  onLoadPreset,
  savedRecipes,
  onLoadSavedRecipe,
  onClearRecipe,
  theme,
  onToggleTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState<string>('');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const actions = useMemo<PaletteAction[]>(() => {
    const items: PaletteAction[] = [];

    // Operations
    for (const op of ALL_OPERATIONS) {
      items.push({
        id: `op-${op.id}`,
        label: op.name,
        subtitle: `${op.category} — ${op.description}`,
        badge: op.badge === 'Node.js' ? 'Node' : 'Fast',
        kind: 'op',
        run: () => onAddOperation(op),
      });
    }

    // Saved Recipes
    for (const saved of savedRecipes) {
      items.push({
        id: `saved-${saved.id}`,
        label: `Load Saved: ${saved.name}`,
        subtitle: `${saved.steps.length} steps · Saved ${new Date(saved.createdAt).toLocaleDateString()}`,
        badge: 'Saved',
        kind: 'saved',
        run: () => onLoadSavedRecipe(saved),
      });
    }

    // Demo Presets
    for (const preset of PRESET_RECIPES) {
      items.push({
        id: `preset-${preset.id}`,
        label: `Demo: ${preset.name}`,
        subtitle: preset.description,
        badge: 'Preset',
        kind: 'preset',
        run: () => onLoadPreset(preset),
      });
    }

    // Quick Commands
    items.push({
      id: 'cmd-theme',
      label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      subtitle: 'Toggle studio color theme',
      badge: 'Theme',
      kind: 'command',
      run: onToggleTheme,
    });

    items.push({
      id: 'cmd-clear',
      label: 'Clear Current Recipe Pipeline',
      subtitle: 'Remove all steps from the active tab',
      badge: 'Action',
      kind: 'command',
      run: onClearRecipe,
    });

    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 20);

    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q)
      )
      .slice(0, 25);
  }, [
    query,
    savedRecipes,
    theme,
    onAddOperation,
    onLoadPreset,
    onLoadSavedRecipe,
    onClearRecipe,
    onToggleTheme,
  ]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (actions.length > 0 ? (i + 1) % actions.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) =>
        actions.length > 0 ? (i - 1 + actions.length) % actions.length : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = actions[selectedIndex];
      if (target) {
        target.run();
        onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 backdrop-blur-sm px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800 bg-slate-950">
          <Search className="w-4 h-4 text-cyan-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type an operation, saved recipe, or command (e.g. Base64, AES, Magic, Theme)..."
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/50">
          {actions.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching operations or commands for "{query}".
            </div>
          ) : (
            actions.map((action, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  type="button"
                  key={action.id}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    action.run();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 text-left transition ${
                    active ? 'bg-cyan-500/15' : 'hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-3">
                    {action.kind === 'op' && <Plus className="w-4 h-4 text-cyan-400 shrink-0" />}
                    {action.kind === 'preset' && (
                      <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    {action.kind === 'saved' && (
                      <Bookmark className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    {action.kind === 'command' &&
                      (action.id === 'cmd-clear' ? (
                        <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
                      ) : theme === 'dark' ? (
                        <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : (
                        <Moon className="w-4 h-4 text-cyan-400 shrink-0" />
                      ))}

                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {action.label}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{action.subtitle}</div>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                    {action.badge}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span>↑↓ Navigate · Enter to Run · Esc to Close</span>
          <span className="font-mono">Ctrl+K / Cmd+K</span>
        </div>
      </div>
    </div>
  );
}
