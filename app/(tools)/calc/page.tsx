'use client';

import { useState } from 'react';

type Tab = 'calc' | 'json' | 'color' | 'base' | 'units';

export default function CalcPage() {
  const [tab, setTab] = useState<Tab>('calc');
  const [calcInput, setCalcInput] = useState('');
  const [calcResult, setCalcResult] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [jsonOutput, setJsonOutput] = useState('');
  const [color, setColor] = useState('#5DCAA5');
  const [baseInput, setBaseInput] = useState('255');
  const [baseFrom, setBaseFrom] = useState(10);
  const [unitVal, setUnitVal] = useState('1');
  const [unitType, setUnitType] = useState('km-mi');

  const evaluate = (expr: string) => {
    try {
      // Safe eval: only allow numbers and math operators
      const clean = expr.replace(/[^0-9+\-*/.()%^ ]/g, '');
      if (!clean) { setCalcResult(''); return; }
      const result = Function('"use strict"; return (' + clean.replace(/\^/g, '**') + ')')();
      setCalcResult(String(result));
    } catch { setCalcResult('Error'); }
  };

  const formatJson = () => {
    try {
      setJsonOutput(JSON.stringify(JSON.parse(jsonInput), null, 2));
    } catch { setJsonOutput('Invalid JSON'); }
  };

  const minifyJson = () => {
    try {
      setJsonOutput(JSON.stringify(JSON.parse(jsonInput)));
    } catch { setJsonOutput('Invalid JSON'); }
  };

  const hexToRgb = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { r, g, b };
  };

  const hexToHsl = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    const rr = r / 255, gg = g / 255, bb = b / 255;
    const max = Math.max(rr, gg, bb), min = Math.min(rr, gg, bb);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rr) h = ((gg - bb) / d + (gg < bb ? 6 : 0)) / 6;
      else if (max === gg) h = ((bb - rr) / d + 2) / 6;
      else h = ((rr - gg) / d + 4) / 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  };

  const convertBase = (val: string, from: number) => {
    try {
      const num = parseInt(val, from);
      if (isNaN(num)) return { dec: '', hex: '', bin: '', oct: '' };
      return { dec: num.toString(10), hex: num.toString(16).toUpperCase(), bin: num.toString(2), oct: num.toString(8) };
    } catch { return { dec: '', hex: '', bin: '', oct: '' }; }
  };

  const convertUnit = (val: string, type: string) => {
    const n = parseFloat(val);
    if (isNaN(n)) return '';
    const conversions: Record<string, [string, string, (v: number) => number]> = {
      'km-mi': ['km', 'miles', (v) => v * 0.621371],
      'mi-km': ['miles', 'km', (v) => v * 1.60934],
      'kg-lb': ['kg', 'lbs', (v) => v * 2.20462],
      'lb-kg': ['lbs', 'kg', (v) => v * 0.453592],
      'c-f': ['°C', '°F', (v) => v * 9/5 + 32],
      'f-c': ['°F', '°C', (v) => (v - 32) * 5/9],
      'cm-in': ['cm', 'inches', (v) => v * 0.393701],
      'in-cm': ['inches', 'cm', (v) => v * 2.54],
      'l-gal': ['liters', 'gallons', (v) => v * 0.264172],
      'gal-l': ['gallons', 'liters', (v) => v * 3.78541],
      'px-rem': ['px', 'rem', (v) => v / 16],
      'rem-px': ['rem', 'px', (v) => v * 16],
    };
    const c = conversions[type];
    if (!c) return '';
    return `${n} ${c[0]} = ${c[2](n).toFixed(4)} ${c[1]}`;
  };

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'calc', label: 'Calculator', icon: '🔢' },
    { id: 'json', label: 'JSON', icon: '{ }' },
    { id: 'color', label: 'Color', icon: '🎨' },
    { id: 'base', label: 'Base', icon: '0x' },
    { id: 'units', label: 'Units', icon: '📐' },
  ];

  const rgb = hexToRgb(color);
  const hsl = hexToHsl(color);
  const bases = convertBase(baseInput, baseFrom);

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition-colors ${tab === t.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              <span className="text-xs">{t.icon}</span> {t.label}
            </button>
          ))}
        </div>

        {/* Calculator */}
        {tab === 'calc' && (
          <div>
            <input value={calcInput} onChange={(e) => { setCalcInput(e.target.value); evaluate(e.target.value); }}
              placeholder="Type a math expression... (e.g. 1920*1080, 15% of 200)"
              className="w-full px-4 py-3.5 bg-white border border-gray-200 rounded-xl text-lg font-mono outline-none focus:border-[#5DCAA5] mb-3" />
            {calcResult && (
              <div className="bg-[#5DCAA5]/10 border border-[#5DCAA5]/20 rounded-xl px-4 py-3 text-right">
                <span className="text-2xl font-mono font-bold text-[#0F8A8A]">= {calcResult}</span>
              </div>
            )}
            <div className="grid grid-cols-4 gap-1.5 mt-4">
              {['7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+'].map((k) => (
                <button key={k} onClick={() => { if (k === '=') evaluate(calcInput); else setCalcInput((p) => p + k); }}
                  className={`py-3 rounded-lg text-lg font-semibold transition-colors ${k === '=' ? 'bg-[#5DCAA5] text-white' : /[+\-*/]/.test(k) ? 'bg-[#6B5CE7]/10 text-[#6B5CE7]' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
                  {k}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* JSON Formatter */}
        {tab === 'json' && (
          <div>
            <textarea value={jsonInput} onChange={(e) => setJsonInput(e.target.value)}
              placeholder='Paste JSON here...' rows={8}
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-mono outline-none focus:border-[#5DCAA5] resize-none mb-2" />
            <div className="flex gap-2 mb-3">
              <button onClick={formatJson} className="px-4 py-2 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold">Format</button>
              <button onClick={minifyJson} className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-600">Minify</button>
              <button onClick={() => { navigator.clipboard.writeText(jsonOutput || jsonInput); }} className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-600">Copy</button>
            </div>
            {jsonOutput && (
              <pre className="bg-gray-900 text-green-400 rounded-xl p-4 text-sm font-mono overflow-auto max-h-[300px]">{jsonOutput}</pre>
            )}
          </div>
        )}

        {/* Color Picker */}
        {tab === 'color' && (
          <div>
            <div className="flex gap-4 items-start mb-4">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
                className="w-20 h-20 rounded-xl cursor-pointer border-0" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
                  <span className="text-xs text-gray-400 w-10">HEX</span>
                  <input value={color} onChange={(e) => setColor(e.target.value)}
                    className="flex-1 font-mono text-sm outline-none" />
                  <button onClick={() => navigator.clipboard.writeText(color)} className="text-xs text-[#5DCAA5] font-semibold">Copy</button>
                </div>
                <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
                  <span className="text-xs text-gray-400 w-10">RGB</span>
                  <span className="font-mono text-sm">rgb({rgb.r}, {rgb.g}, {rgb.b})</span>
                  <button onClick={() => navigator.clipboard.writeText(`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`)} className="text-xs text-[#5DCAA5] font-semibold ml-auto">Copy</button>
                </div>
                <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
                  <span className="text-xs text-gray-400 w-10">HSL</span>
                  <span className="font-mono text-sm">hsl({hsl.h}, {hsl.s}%, {hsl.l}%)</span>
                  <button onClick={() => navigator.clipboard.writeText(`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`)} className="text-xs text-[#5DCAA5] font-semibold ml-auto">Copy</button>
                </div>
              </div>
            </div>
            <div className="h-12 rounded-xl" style={{ background: color }} />
          </div>
        )}

        {/* Base Converter */}
        {tab === 'base' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input value={baseInput} onChange={(e) => setBaseInput(e.target.value)}
                className="flex-1 px-4 py-3 bg-white border border-gray-200 rounded-xl font-mono outline-none focus:border-[#5DCAA5]" placeholder="Enter a number" />
              <select value={baseFrom} onChange={(e) => setBaseFrom(Number(e.target.value))}
                className="px-3 py-3 border border-gray-200 rounded-xl text-sm outline-none">
                <option value={10}>Decimal</option>
                <option value={16}>Hex</option>
                <option value={2}>Binary</option>
                <option value={8}>Octal</option>
              </select>
            </div>
            {['Decimal|dec|10', 'Hex|hex|16', 'Binary|bin|2', 'Octal|oct|8'].map((row) => {
              const [label, key, base] = row.split('|');
              return (
                <div key={key} className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-4 py-2.5">
                  <span className="text-xs text-gray-400 w-16">{label}</span>
                  <span className="font-mono text-sm flex-1">{bases[key as keyof typeof bases]}</span>
                  <button onClick={() => navigator.clipboard.writeText(bases[key as keyof typeof bases])} className="text-xs text-[#5DCAA5] font-semibold">Copy</button>
                </div>
              );
            })}
          </div>
        )}

        {/* Unit Converter */}
        {tab === 'units' && (
          <div>
            <div className="flex gap-2 mb-4">
              <input value={unitVal} onChange={(e) => setUnitVal(e.target.value)}
                className="flex-1 px-4 py-3 bg-white border border-gray-200 rounded-xl font-mono outline-none focus:border-[#5DCAA5]" placeholder="Value" type="number" />
              <select value={unitType} onChange={(e) => setUnitType(e.target.value)}
                className="px-3 py-3 border border-gray-200 rounded-xl text-sm outline-none">
                <optgroup label="Length">
                  <option value="km-mi">km → miles</option>
                  <option value="mi-km">miles → km</option>
                  <option value="cm-in">cm → inches</option>
                  <option value="in-cm">inches → cm</option>
                </optgroup>
                <optgroup label="Weight">
                  <option value="kg-lb">kg → lbs</option>
                  <option value="lb-kg">lbs → kg</option>
                </optgroup>
                <optgroup label="Temperature">
                  <option value="c-f">°C → °F</option>
                  <option value="f-c">°F → °C</option>
                </optgroup>
                <optgroup label="Volume">
                  <option value="l-gal">liters → gallons</option>
                  <option value="gal-l">gallons → liters</option>
                </optgroup>
                <optgroup label="CSS">
                  <option value="px-rem">px → rem</option>
                  <option value="rem-px">rem → px</option>
                </optgroup>
              </select>
            </div>
            <div className="bg-[#5DCAA5]/10 border border-[#5DCAA5]/20 rounded-xl px-4 py-3 text-center">
              <span className="text-lg font-mono font-bold text-[#0F8A8A]">{convertUnit(unitVal, unitType)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
