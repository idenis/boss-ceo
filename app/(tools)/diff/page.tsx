'use client';

import { useState, useMemo } from 'react';

interface DiffLine {
  type: 'same' | 'add' | 'remove' | 'change';
  left: string;
  right: string;
  lineLeft: number;
  lineRight: number;
}

function computeDiff(a: string, b: string): DiffLine[] {
  const linesA = a.split('\n');
  const linesB = b.split('\n');
  const result: DiffLine[] = [];
  const max = Math.max(linesA.length, linesB.length);
  let li = 0, ri = 0;

  // Simple line-by-line diff (not LCS, but fast and readable)
  for (let i = 0; i < max; i++) {
    const la = linesA[i];
    const lb = linesB[i];
    if (la === undefined && lb !== undefined) {
      result.push({ type: 'add', left: '', right: lb, lineLeft: 0, lineRight: ++ri });
    } else if (lb === undefined && la !== undefined) {
      result.push({ type: 'remove', left: la, right: '', lineLeft: ++li, lineRight: 0 });
    } else if (la === lb) {
      result.push({ type: 'same', left: la!, right: lb!, lineLeft: ++li, lineRight: ++ri });
    } else {
      result.push({ type: 'change', left: la!, right: lb!, lineLeft: ++li, lineRight: ++ri });
    }
  }
  return result;
}

export default function DiffPage() {
  const [left, setLeft] = useState('');
  const [right, setRight] = useState('');
  const [showDiff, setShowDiff] = useState(false);

  const diff = useMemo(() => computeDiff(left, right), [left, right]);
  const stats = useMemo(() => {
    const adds = diff.filter(d => d.type === 'add').length;
    const removes = diff.filter(d => d.type === 'remove').length;
    const changes = diff.filter(d => d.type === 'change').length;
    return { adds, removes, changes, same: diff.filter(d => d.type === 'same').length };
  }, [diff]);

  const swap = () => { const tmp = left; setLeft(right); setRight(tmp); };

  const bgColor = (type: string) => {
    if (type === 'add') return 'bg-green-50';
    if (type === 'remove') return 'bg-red-50';
    if (type === 'change') return 'bg-amber-50';
    return '';
  };

  const textColor = (type: string) => {
    if (type === 'add') return 'text-green-700';
    if (type === 'remove') return 'text-red-700';
    if (type === 'change') return 'text-amber-700';
    return 'text-gray-600';
  };

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {!showDiff ? (
          <>
            {/* Input mode */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 block">Original</label>
                <textarea value={left} onChange={(e) => setLeft(e.target.value)}
                  placeholder="Paste original text or code..."
                  rows={14} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-mono outline-none focus:border-[#5DCAA5] resize-none" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 block">Modified</label>
                <textarea value={right} onChange={(e) => setRight(e.target.value)}
                  placeholder="Paste modified text or code..."
                  rows={14} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-mono outline-none focus:border-[#5DCAA5] resize-none" />
              </div>
            </div>
            <div className="flex gap-2 justify-center">
              <button onClick={() => setShowDiff(true)} disabled={!left && !right}
                className="px-6 py-2.5 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold hover:bg-[#0F8A8A] transition-colors disabled:opacity-40">
                Compare
              </button>
              <button onClick={swap} className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-50">⇄ Swap</button>
              <button onClick={() => { setLeft(''); setRight(''); }} className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-50">Clear</button>
            </div>
          </>
        ) : (
          <>
            {/* Diff view */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex gap-3 text-xs font-medium">
                <span className="text-green-600">+{stats.adds} added</span>
                <span className="text-red-500">-{stats.removes} removed</span>
                <span className="text-amber-600">~{stats.changes} changed</span>
                <span className="text-gray-400">{stats.same} same</span>
              </div>
              <button onClick={() => setShowDiff(false)} className="text-xs text-gray-500 hover:text-gray-700">← Edit</button>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="grid grid-cols-2 text-[10px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">
                <div className="px-4 py-1.5 border-r border-gray-200">Original</div>
                <div className="px-4 py-1.5">Modified</div>
              </div>
              <div className="max-h-[500px] overflow-auto">
                {diff.map((d, i) => (
                  <div key={i} className={`grid grid-cols-2 text-xs font-mono ${bgColor(d.type)} border-b border-gray-50`}>
                    <div className={`px-4 py-1 border-r border-gray-100 flex ${d.type === 'remove' || d.type === 'change' ? textColor(d.type) : 'text-gray-600'}`}>
                      <span className="w-8 text-gray-300 shrink-0 select-none">{d.lineLeft || ''}</span>
                      <span className="whitespace-pre-wrap break-all">{d.left}</span>
                    </div>
                    <div className={`px-4 py-1 flex ${d.type === 'add' || d.type === 'change' ? textColor(d.type) : 'text-gray-600'}`}>
                      <span className="w-8 text-gray-300 shrink-0 select-none">{d.lineRight || ''}</span>
                      <span className="whitespace-pre-wrap break-all">{d.right}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
