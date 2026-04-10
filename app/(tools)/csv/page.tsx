'use client';

import { useState, useMemo } from 'react';
import { Button, Badge, Input, Textarea } from '@/components/ui';
import { Download01, SearchSm, Plus, Copy01, Trash01 } from '@untitledui/icons';

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let current = '';
  let inQuotes = false;
  let row: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') { current += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if ((ch === ',' || ch === '\t') && !inQuotes) {
      row.push(current.trim());
      current = '';
    } else if (ch === '\n' && !inQuotes) {
      row.push(current.trim());
      if (row.some(c => c)) rows.push(row);
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }
  row.push(current.trim());
  if (row.some(c => c)) rows.push(row);
  return rows;
}

function toCSV(data: string[][]): string {
  return data.map(row => row.map(cell => cell.includes(',') || cell.includes('"') || cell.includes('\n') ? `"${cell.replace(/"/g, '""')}"` : cell).join(',')).join('\n');
}

export default function CSVPage() {
  const [raw, setRaw] = useState('');
  const [data, setData] = useState<string[][]>([]);
  const [hasHeader, setHasHeader] = useState(true);
  const [sortCol, setSortCol] = useState(-1);
  const [sortAsc, setSortAsc] = useState(true);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<{ r: number; c: number } | null>(null);

  const parseAndSet = (text: string) => {
    setRaw(text);
    setData(parseCSV(text));
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => parseAndSet(e.target?.result as string);
    reader.readAsText(file);
  };

  const headers = hasHeader && data.length > 0 ? data[0] : [];
  const body = hasHeader ? data.slice(1) : data;

  const filtered = useMemo(() => {
    let rows = [...body];
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(row => row.some(cell => cell.toLowerCase().includes(q)));
    }
    if (sortCol >= 0) {
      rows.sort((a, b) => {
        const va = a[sortCol] || '';
        const vb = b[sortCol] || '';
        const na = parseFloat(va);
        const nb = parseFloat(vb);
        if (!isNaN(na) && !isNaN(nb)) return sortAsc ? na - nb : nb - na;
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      });
    }
    return rows;
  }, [body, search, sortCol, sortAsc]);

  const updateCell = (r: number, c: number, val: string) => {
    const actualRow = hasHeader ? r + 1 : r;
    const newData = [...data];
    newData[actualRow] = [...newData[actualRow]];
    newData[actualRow][c] = val;
    setData(newData);
    setRaw(toCSV(newData));
  };

  const addRow = () => {
    const cols = data[0]?.length || 3;
    setData([...data, Array(cols).fill('')]);
  };

  const addCol = () => {
    setData(data.map(row => [...row, '']));
  };

  const exportCSV = () => {
    const blob = new Blob([toCSV(data)], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'boss-csv-export.csv';
    a.click();
  };

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-screen-xl mx-auto px-6 py-6">
        {data.length === 0 ? (
          /* Input mode */
          <div>
            <Textarea value={raw} onChange={(e) => setRaw(e.target.value)}
              placeholder="Paste CSV data here (comma or tab separated)..."
              rows={12} textareaClassName="font-mono text-sm resize-none" wrapperClassName="mb-3" />
            <div className="flex gap-2 justify-center">
              <Button onClick={() => parseAndSet(raw)} isDisabled={!raw.trim()} color="primary-teal" size="md">View as Table</Button>
              <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-gray-300 ring-inset hover:bg-gray-50 transition-all">
                Open File
                <input type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
              </label>
            </div>
          </div>
        ) : (
          /* Table mode */
          <div>
            {/* Toolbar */}
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <Input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..." icon={SearchSm} size="sm" wrapperClassName="w-48" />
              <label className="flex items-center gap-1.5 text-xs text-gray-500">
                <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} /> Header row
              </label>
              <div className="ml-auto flex gap-1.5">
                <Button onClick={addRow} color="secondary" size="xs" iconLeading={Plus}>Row</Button>
                <Button onClick={addCol} color="secondary" size="xs" iconLeading={Plus}>Col</Button>
                <Button onClick={exportCSV} color="primary-teal" size="xs" iconLeading={Download01}>Export</Button>
                <Button onClick={() => { navigator.clipboard.writeText(toCSV(data)); }} color="secondary" size="xs" iconLeading={Copy01}>Copy</Button>
                <Button onClick={() => { setData([]); setRaw(''); }} color="tertiary" size="xs">New</Button>
              </div>
            </div>

            {/* Stats */}
            <div className="text-xs text-gray-400 mb-2">
              {filtered.length} rows × {(headers.length || data[0]?.length || 0)} cols
              {search && ` (${body.length} total)`}
            </div>

            {/* Table */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-auto max-h-[500px]">
              <table className="w-full text-sm">
                {hasHeader && headers.length > 0 && (
                  <thead className="sticky top-0 bg-gray-50 z-10">
                    <tr>
                      <th className="px-2 py-2 text-left text-[10px] text-gray-400 font-semibold w-10">#</th>
                      {headers.map((h, i) => (
                        <th key={i} onClick={() => { if (sortCol === i) setSortAsc(!sortAsc); else { setSortCol(i); setSortAsc(true); } }}
                          className="px-3 py-2 text-left text-xs font-semibold text-gray-600 cursor-pointer hover:bg-gray-100 whitespace-nowrap">
                          {h} {sortCol === i ? (sortAsc ? '↑' : '↓') : ''}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {filtered.map((row, ri) => (
                    <tr key={ri} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-2 py-1.5 text-[10px] text-gray-300">{ri + 1}</td>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-3 py-1.5 text-sm" onClick={() => setEditing({ r: ri, c: ci })}>
                          {editing?.r === ri && editing?.c === ci ? (
                            <input autoFocus value={cell} onChange={(e) => updateCell(ri, ci, e.target.value)}
                              onBlur={() => setEditing(null)} onKeyDown={(e) => { if (e.key === 'Enter') setEditing(null); }}
                              className="w-full outline-none bg-[#5DCAA5]/5 px-1 -mx-1 rounded" />
                          ) : (
                            <span className="cursor-text">{cell}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!raw && data.length === 0 && (
          <div className="text-center pt-4 text-gray-400">
            <div className="text-xs mt-1 text-gray-300">Paste CSV, edit as spreadsheet, export. No upload to any server.</div>
          </div>
        )}
      </div>
    </div>
  );
}
