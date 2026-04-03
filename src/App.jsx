import React, { useState, useEffect, useRef } from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragOverlay } from '@dnd-kit/core';
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Trash2, UserPlus, Palette, ChevronUp, ChevronDown, X, Settings, Download, Upload, AlertTriangle } from 'lucide-react';

// Character Palette - 14-color accessible palette
const PALETTE = [
  { bg: 'bg-white', text: 'text-black' },           
  { bg: 'bg-black', text: 'text-white' },          
  { bg: 'bg-blue-600', text: 'text-white' },       
  { bg: 'bg-rose-500', text: 'text-white' },       
  { bg: 'bg-emerald-400', text: 'text-emerald-950' }, 
  { bg: 'bg-yellow-300', text: 'text-yellow-950' }, 
  { bg: 'bg-amber-800', text: 'text-amber-50' },    
  { bg: 'bg-slate-400', text: 'text-slate-950' },   
  { bg: 'bg-violet-500', text: 'text-white' },      
  { bg: 'bg-orange-400', text: 'text-orange-950' }, 
  { bg: 'bg-pink-300', text: 'text-pink-950' },     
  { bg: 'bg-cyan-300', text: 'text-cyan-950' },     
  { bg: 'bg-lime-300', text: 'text-lime-950' },     
  { bg: 'bg-teal-500', text: 'text-white' },        
];

const THEMES = [
  { id: 'paper', name: 'Paper', type: 'light', bg: 'bg-neutral-50', ui: 'bg-white', text: 'text-neutral-900', subtext: 'text-neutral-500', border: 'border-black/10', contrastBorder: 'border-black' },
  { id: 'sky', name: 'Sky', type: 'light', bg: 'bg-sky-50', ui: 'bg-white', text: 'text-sky-950', subtext: 'text-sky-600/60', border: 'border-black/10', contrastBorder: 'border-black' },
  { id: 'mint', name: 'Mint', type: 'light', bg: 'bg-emerald-50', ui: 'bg-white', text: 'text-emerald-950', subtext: 'text-emerald-600/60', border: 'border-black/10', contrastBorder: 'border-black' },
  { id: 'sepia', name: 'Sepia', type: 'light', bg: 'bg-[#f4ecd8]', ui: 'bg-[#fdf9f0]', text: 'text-amber-950', subtext: 'text-amber-800/60', border: 'border-black/10', contrastBorder: 'border-black' },
  { id: 'charcoal', name: 'Charcoal', type: 'dark', bg: 'bg-neutral-900', ui: 'bg-neutral-800', text: 'text-neutral-100', subtext: 'text-neutral-400', border: 'border-white/10', contrastBorder: 'border-white' },
  { id: 'midnight', name: 'Midnight', type: 'dark', bg: 'bg-neutral-950', ui: 'bg-neutral-900', text: 'text-white', subtext: 'text-neutral-500', border: 'border-white/10', contrastBorder: 'border-white' },
];

const Note = ({ note, character, onUpdate, onDelete, isOverlay, theme }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: note.id });
  const style = { transform: CSS.Translate.toString(transform), transition, opacity: isDragging && !isOverlay ? 0.3 : 1, zIndex: isOverlay ? 1000 : 'auto' };
  const isDarkCard = character?.text?.includes('white') || character?.text?.includes('50');
  const headerClass = isDarkCard ? "bg-white/60 text-black" : "bg-black/60 text-white";

  return (
    <div ref={setNodeRef} style={style} className={`${character?.bg || 'bg-white'} rounded shadow-md mb-2 ${isOverlay ? 'cursor-grabbing rotate-3 scale-105' : 'cursor-grab'} active:cursor-grabbing group relative border ${theme.contrastBorder} overflow-hidden`}>
      <div {...attributes} {...listeners} className={`px-2 py-1 text-[9px] font-black uppercase tracking-wider mb-1 ${headerClass}`}>
        {character?.name || 'Unknown'}
      </div>
      <div className="p-2 pt-0">
        <textarea 
          className={`bg-transparent w-full text-xs outline-none resize-none leading-tight font-medium ${character?.text || 'text-black'}`} 
          value={note.text} 
          onChange={(e) => onUpdate(note.id, e.target.value)} 
          rows={2} 
        />
      </div>
      {!isOverlay && (
        <button onClick={() => onDelete(note.id)} className={`absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-0.5 rounded transition ${isDarkCard ? 'text-black hover:bg-black/10' : 'text-white hover:bg-white/10'}`} >
          <Trash2 size={10} />
        </button>
      )}
    </div>
  );
};

export default function App() {
  const fileInputRef = useRef(null);
  const [activeThemeId, setActiveThemeId] = useState(() => localStorage.getItem('sp-theme-id') || 'sepia');
  const [isLegendOpen, setIsLegendOpen] = useState(true);
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeId, setActiveId] = useState(null);
  
  const [characters, setCharacters] = useState(() => JSON.parse(localStorage.getItem('sp-chars')) || [{ id: 'c1', name: 'Peter Petrelli', ...PALETTE[0] }, { id: 'c2', name: 'Hiro Nakamura', ...PALETTE[2] }, { id: 'c1', name: 'Claire Bennett', ...PALETTE[3] }]);
  const [notes, setNotes] = useState(() => JSON.parse(localStorage.getItem('sp-notes')) || []);
  const [deletedNotes, setDeletedNotes] = useState(() => JSON.parse(localStorage.getItem('sp-trash')) || []);
  const [columns, setColumns] = useState(() => JSON.parse(localStorage.getItem('sp-cols')) || [{ id: 'col-1', title: 'Genesis' }, { id: 'col-2', title: "Don't Look Back" }]);
  const [rows, setRows] = useState(() => JSON.parse(localStorage.getItem('sp-rows')) || [{ id: 'row-1', title: 'Save the Cheerleader' }, { id: 'row-2', title: 'I Can Fly' }]);

  useEffect(() => {
    localStorage.setItem('sp-theme-id', activeThemeId);
    localStorage.setItem('sp-chars', JSON.stringify(characters));
    localStorage.setItem('sp-notes', JSON.stringify(notes));
    localStorage.setItem('sp-trash', JSON.stringify(deletedNotes));
    localStorage.setItem('sp-cols', JSON.stringify(columns));
    localStorage.setItem('sp-rows', JSON.stringify(rows));
  }, [activeThemeId, characters, notes, deletedNotes, columns, rows]);

  const currentTheme = THEMES.find(t => t.id === activeThemeId) || THEMES[0];

  const exportData = () => {
    const dataStr = JSON.stringify({ characters, notes, deletedNotes, columns, rows }, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sticky-plot-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const importData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!window.confirm("This will overwrite your current board. Proceed?")) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const json = JSON.parse(evt.target.result);
        if (json.characters) setCharacters(json.characters);
        if (json.notes) setNotes(json.notes);
        if (json.deletedNotes) setDeletedNotes(json.deletedNotes);
        if (json.columns) setColumns(json.columns);
        if (json.rows) setRows(json.rows);
        setIsSettingsOpen(false);
      } catch (err) { alert("Invalid file format."); }
    };
    reader.readAsText(file);
  };

  const clearData = () => {
    if (!window.confirm("Clear everything?")) return;
    setCharacters(DEFAULT_CHARS);
    setNotes([]);
    setDeletedNotes([]);
    setColumns([{ id: 'col-1', title: 'Act I' }, { id: 'col-2', title: "Act II" }]);
    setRows([{ id: 'row-1', title: 'Main Plot' }, { id: 'row-2', title: 'Subplot A' }]);
    setIsSettingsOpen(false);
  };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const handleDragStart = (event) => setActiveId(event.active.id);
  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;
    const activeNote = notes.find(n => n.id === active.id) || deletedNotes.find(n => n.id === active.id);
    if (!activeNote) return;

    if (over.id === 'trash-bin') {
      setNotes(prev => prev.filter(n => n.id !== active.id));
      if (!deletedNotes.find(n => n.id === active.id)) setDeletedNotes(prev => [activeNote, ...prev]);
      return;
    }
    if (over.id.toString().startsWith('gutter-v-')) {
      const index = parseInt(over.id.toString().split('-')[2]);
      const newColId = `col-${Date.now()}`;
      setColumns(prev => { const c = [...prev]; c.splice(index, 0, { id: newColId, title: 'New Beat' }); return c; });
      moveNoteToBoard(active.id, rows[0].id, newColId);
      return;
    }
    if (over.id.toString().startsWith('gutter-h-')) {
      const index = parseInt(over.id.toString().split('-')[2]);
      const newRowId = `row-${Date.now()}`;
      setRows(prev => { const r = [...prev]; r.splice(index, 0, { id: newRowId, title: 'New Subplot' }); return r; });
      moveNoteToBoard(active.id, newRowId, columns[0].id);
      return;
    }
    if (over.id.toString().includes('::')) {
      const [rowId, colId] = over.id.split('::');
      moveNoteToBoard(active.id, rowId, colId);
    }
  };

  const moveNoteToBoard = (noteId, rowId, colId) => {
    const inTrash = deletedNotes.find(n => n.id === noteId);
    if (inTrash) {
      setDeletedNotes(prev => prev.filter(n => n.id !== noteId));
      setNotes(prev => [...prev, { ...inTrash, rowId, colId }]);
    } else {
      setNotes(prev => prev.map(n => n.id === noteId ? { ...n, rowId, colId } : n));
    }
  };

  const overlayNote = notes.find(n => n.id === activeId) || deletedNotes.find(n => n.id === activeId);

  return (
    <div className={`h-screen w-screen flex flex-col overflow-hidden relative transition-colors duration-500 ${currentTheme.bg} ${currentTheme.text}`}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <header className={`flex-none border-b transition-all px-6 z-10 ${currentTheme.ui} ${currentTheme.border} ${isLegendOpen ? 'py-6 h-auto' : 'py-2 h-12'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSettingsOpen(true)} className="flex items-center gap-2 group">
                <h1 className={`text-xl font-black italic tracking-tighter shrink-0 transition-colors ${currentTheme.text} group-hover:text-sky-500`}>STICKY PLOT</h1>
                <Settings size={14} className={`${currentTheme.subtext} group-hover:rotate-90 transition-all duration-300`} />
              </button>
              {!isLegendOpen && (
                <div className="flex flex-wrap gap-1.5 overflow-hidden max-h-6">
                  {characters.map(c => (
                    <button key={c.id} className={`w-3.5 h-3.5 rounded-full ${c.bg} border ${currentTheme.contrastBorder} hover:scale-125 transition shrink-0 shadow-sm`} />
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setIsLegendOpen(!isLegendOpen)} className={`p-1.5 hover:bg-black/5 rounded-lg transition flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ${currentTheme.subtext}`}>
              {isLegendOpen ? <><ChevronUp size={14} /> Close</> : <><ChevronDown size={14} /> Open Legend</>}
            </button>
          </div>
          {isLegendOpen && (
            <div className={`mt-4 flex flex-wrap items-center gap-3 p-4 rounded-2xl border shadow-inner ${currentTheme.bg} ${currentTheme.border}`}>
              {characters.map(char => (
                <div key={char.id} className={`flex items-center gap-2 pl-1 pr-3 py-1 rounded-full border ${currentTheme.contrastBorder} ${char.bg} shadow-md group transition-all shrink-0`}>
                  <button onClick={() => setCharacters(prev => prev.map(c => c.id === char.id ? {...c, ...PALETTE[(PALETTE.findIndex(p => p.bg === c.bg) + 1) % PALETTE.length]} : c))} className={`w-5 h-5 rounded-full bg-black/10 hover:bg-black/30 flex items-center justify-center transition border ${currentTheme.contrastBorder}`}>
                    <Palette size={10} className={char.text} />
                  </button>
                  <input className={`bg-transparent text-[11px] font-black outline-none w-20 ${char.text}`} value={char.name} onChange={(e) => setCharacters(prev => prev.map(c => c.id === char.id ? {...c, name: e.target.value} : c))} />
                  <button onClick={() => setCharacters(prev => prev.filter(c => c.id !== char.id))} className={`opacity-0 group-hover:opacity-60 hover:opacity-100 ${char.text}`}><Trash2 size={10} /></button>
                </div>
              ))}
              <button onClick={() => setCharacters([...characters, { id: `c-${Date.now()}`, name: 'New Character', ...PALETTE[0] }])} className={`flex items-center gap-2 px-3 py-1.5 rounded-full border border-dashed text-[11px] font-black uppercase shrink-0 transition-all ${currentTheme.subtext} border-current hover:text-sky-500`}>
                <UserPlus size={12} /> New Character
              </button>
            </div>
          )}
        </header>

        <main className="flex-1 overflow-auto p-8 scrollbar-thin">
          <div className="inline-flex min-w-full flex-col pb-20">
            <div className="flex">
              <div className="w-56 pr-6 pt-16 flex-none">
                {rows.map((row, rIdx) => (
                  <React.Fragment key={row.id}>
                    <Gutter type="h" id={`gutter-h-${rIdx}`} theme={currentTheme} />
                    <div className="h-64 flex items-center justify-end mb-4 group/row relative">
                      <button onClick={() => {
                        const removing = notes.filter(n => n.rowId === row.id);
                        setDeletedNotes(prev => [...removing, ...prev]);
                        setRows(rows.filter(r => r.id !== row.id));
                        setNotes(notes.filter(n => n.rowId !== row.id));
                      }} className="absolute -left-6 opacity-0 group-hover/row:opacity-100 p-1 text-red-500 transition"><Trash2 size={14} /></button>
                      <input className={`bg-transparent text-right font-black outline-none w-full uppercase text-[10px] tracking-[0.2em] ${currentTheme.subtext} focus:${currentTheme.text}`} value={row.title} onChange={(e) => { const r = [...rows]; r[rIdx].title = e.target.value; setRows(r); }} />
                    </div>
                  </React.Fragment>
                ))}
                <Gutter type="h" id={`gutter-h-${rows.length}`} theme={currentTheme} />
                <button onClick={() => setRows([...rows, { id: `row-${Date.now()}`, title: 'New Subplot' }])} className={`w-full py-3 mt-4 text-[10px] font-black uppercase tracking-[0.2em] transition text-right ${currentTheme.subtext} hover:text-sky-500`}>New Subplot</button>
              </div>
              <div className="flex">
                {columns.map((col, colIdx) => (
                  <React.Fragment key={col.id}>
                    <Gutter type="v" id={`gutter-v-${colIdx}`} theme={currentTheme} />
                    <div className="w-72 flex-none group/col px-2">
                      <div className="h-12 flex items-center justify-center mb-4 relative">
                        <button onClick={() => {
                          const removing = notes.filter(n => n.colId === col.id);
                          setDeletedNotes(prev => [...removing, ...prev]);
                          setColumns(columns.filter(c => c.id !== col.id));
                          setNotes(notes.filter(n => n.colId !== col.id));
                        }} className="absolute -top-6 opacity-0 group-hover/col:opacity-100 p-1 text-red-500 transition"><Trash2 size={14} /></button>
                        <input className={`text-center font-black outline-none w-full py-2 rounded-lg border text-xs uppercase tracking-[0.15em] h-full ${currentTheme.ui} ${currentTheme.border} ${currentTheme.text} focus:border-sky-500`} value={col.title} onChange={(e) => { const c = [...columns]; c[colIdx].title = e.target.value; setColumns(c); }} />
                      </div>
                      {rows.map(row => (
                        <div key={`${row.id}::${col.id}`} className="h-64 mb-4">
                          <Cell id={`${row.id}::${col.id}`} theme={currentTheme} notes={notes.filter(n => n.rowId === row.id && n.colId === col.id)} characters={characters} onAddNote={(charId) => setNotes([...notes, { id: `n-${Date.now()}`, rowId: row.id, colId: col.id, charId, text: '' }])} onUpdateNote={(id, text) => setNotes(prev => prev.map(n => n.id === id ? {...n, text} : n))} onDeleteNote={(id) => { const n = notes.find(x => x.id === id); setDeletedNotes(prev => [n, ...prev]); setNotes(prev => prev.filter(x => x.id !== id)); }} />
                        </div>
                      ))}
                    </div>
                  </React.Fragment>
                ))}
                <Gutter type="v" id={`gutter-v-${columns.length}`} theme={currentTheme} />
                <div className="w-72 flex-none h-12 mb-4 px-2 ml-4">
                  <button onClick={() => setColumns([...columns, { id: `col-${Date.now()}`, title: 'New Beat' }])} className={`w-full h-full rounded-lg font-black text-xs uppercase tracking-[0.15em] transition flex items-center justify-center border border-dashed ${currentTheme.subtext} border-current hover:text-sky-500`}>New Plot Beat</button>
                </div>
              </div>
            </div>
          </div>
          <TrashZone id="trash-bin" onClick={() => setIsTrashOpen(true)} count={deletedNotes.length} />
          <DragOverlay>{activeId && overlayNote ? <Note note={overlayNote} character={characters.find(c => c.id === overlayNote.charId)} theme={currentTheme} isOverlay /> : null}</DragOverlay>
        </main>

        {/* SETTINGS MODAL */}
        {isSettingsOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div className={`w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border ${currentTheme.ui} ${currentTheme.border} ${currentTheme.text}`}>
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-lg font-black uppercase tracking-tighter">Settings</h2>
                  <button onClick={() => setIsSettingsOpen(false)} className={`${currentTheme.subtext} hover:${currentTheme.text} transition`}><X size={20}/></button>
                </div>
                
                <div className="mb-8 space-y-3">
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">Theme Selection</span>
                  <div className="flex flex-wrap gap-3 p-3 rounded-2xl border bg-black/5 dark:bg-white/5 border-current/10">
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setActiveThemeId(t.id)}
                        className={`w-10 h-10 rounded-full border-2 transition-all hover:scale-110 flex items-center justify-center ${t.bg} ${activeThemeId === t.id ? 'border-sky-500 ring-2 ring-sky-500/20' : 'border-transparent'}`}
                        title={t.name}
                      >
                        {activeThemeId === t.id && <div className="w-2 h-2 rounded-full bg-sky-500 shadow-sm" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <button onClick={exportData} className={`w-full flex items-center justify-between p-4 border rounded-2xl transition-all border-current/10 hover:bg-sky-500/10`}>
                    <div className="flex items-center gap-4 text-sky-500"><Download size={18}/><span className={`font-bold text-sm ${currentTheme.text}`}>Export JSON</span></div>
                  </button>
                  <button onClick={() => fileInputRef.current.click()} className={`w-full flex items-center justify-between p-4 border rounded-2xl transition-all border-current/10 hover:bg-amber-500/10`}>
                    <div className="flex items-center gap-4 text-amber-500"><Upload size={18}/><span className={`font-bold text-sm ${currentTheme.text}`}>Import JSON</span></div>
                  </button>
                  <input type="file" ref={fileInputRef} onChange={importData} accept=".json" className="hidden" />
                  <button onClick={clearData} className={`w-full flex items-center justify-between p-4 border rounded-2xl transition-all border-current/10 hover:bg-red-500/10 mt-6`}>
                    <div className="flex items-center gap-4 text-red-500"><Trash2 size={18}/><span className="font-bold text-sm">Clear Board</span></div>
                  </button>
                </div>
              </div>
              <div className="p-4 text-center bg-black/5">
                <p className="text-[10px] font-black uppercase tracking-widest opacity-30">Sticky Plot v1.1.0</p>
              </div>
            </div>
          </div>
        )}

        {/* TRASH SIDEBAR */}
        {isTrashOpen && (
          <div className={`fixed inset-y-0 right-0 w-80 border-l shadow-2xl z-50 flex flex-col p-6 transition-colors ${currentTheme.ui} ${currentTheme.border}`}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-black uppercase tracking-widest text-xs opacity-40">Trash</h2>
              <button onClick={() => setIsTrashOpen(false)} className={`hover:${currentTheme.text} transition ${currentTheme.subtext}`}><X size={20}/></button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin">
              {deletedNotes.length === 0 && <div className="text-[10px] text-center mt-20 opacity-30 font-bold uppercase tracking-widest">Empty</div>}
              <SortableContext items={deletedNotes.map(n => n.id)} strategy={verticalListSortingStrategy}>
                {deletedNotes.map(n => (
                  <Note key={n.id} note={n} theme={currentTheme} character={characters.find(c => c.id === n.charId)} onUpdate={(id, text) => setDeletedNotes(prev => prev.map(n => n.id === id ? {...n, text} : n))} onDelete={(id) => setDeletedNotes(prev => prev.filter(n => n.id !== id))} />
                ))}
              </SortableContext>
            </div>
            <button onClick={() => { if(window.confirm("Empty trash?")) setDeletedNotes([]); }} className="mt-4 py-2 text-[10px] font-black text-red-500 uppercase tracking-widest opacity-60 hover:opacity-100 transition">Delete Permanently</button>
          </div>
        )}
      </DndContext>
    </div>
  );
}

function Cell({ id, notes, characters, onAddNote, onUpdateNote, onDeleteNote, theme }) {
  const { setNodeRef, isOver } = useSortable({ id });
  return (
    <div ref={setNodeRef} className={`w-full h-full p-3 rounded-2xl border transition-all flex flex-col ${isOver ? 'bg-sky-500/10 border-sky-500/50 scale-[1.01]' : `${theme.bg} ${theme.border}`}`}>
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <SortableContext items={notes.map(n => n.id)} strategy={verticalListSortingStrategy}>
          {notes.map(n => <Note key={n.id} note={n} theme={theme} character={characters.find(c => c.id === n.charId)} onUpdate={onUpdateNote} onDelete={onDeleteNote} />)}
        </SortableContext>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 justify-center p-2 rounded-xl opacity-0 hover:opacity-100 transition-opacity bg-black/5 dark:bg-white/5">
        {characters.map(c => (
          <button 
            key={c.id} 
            onClick={() => onAddNote(c.id)} 
            className={`w-3.5 h-3.5 rounded-full ${c.bg} border ${theme.contrastBorder} hover:scale-125 transition shrink-0 shadow-sm`} 
          />
        ))}
      </div>
    </div>
  );
}

function Gutter({ id, type, theme }) {
  const { setNodeRef, isOver } = useSortable({ id });
  const isVertical = type === 'v';
  return (
    <div ref={setNodeRef} className={`${isVertical ? 'w-10 h-full' : 'w-full h-8'} flex items-center justify-center transition-all`}>
      <div className={`${isVertical ? 'w-px h-full' : 'h-px w-full'} transition-colors ${isOver ? 'bg-sky-500 shadow-[0_0_8px_#0ea5e9]' : theme.type === 'light' ? 'bg-black/10' : 'bg-white/10'}`} />
    </div>
  );
}

function TrashZone({ id, onClick, count }) {
  const { setNodeRef, isOver } = useSortable({ id });
  return (
    <button ref={setNodeRef} onClick={onClick} className={`fixed bottom-8 right-8 w-16 h-16 rounded-full flex items-center justify-center transition-all z-40 border-2 ${isOver ? 'bg-red-500 border-red-400 scale-110 rotate-12 shadow-2xl text-white' : 'bg-neutral-800 border-neutral-700 text-neutral-500 hover:text-white shadow-xl'}`}>
      <Trash2 size={24} />
      {count > 0 && <span className="absolute -top-1 -right-1 bg-white text-black text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-neutral-800">{count}</span>}
    </button>
  );
}