const fs = require('fs');
const path = require('path');

const replacements = [
  // Backgrounds
  { regex: /bg-slate-950/g, replacement: 'bg-slate-50' },
  { regex: /bg-slate-900/g, replacement: 'bg-white' },
  { regex: /bg-slate-800/g, replacement: 'bg-slate-100' },
  { regex: /bg-slate-700/g, replacement: 'bg-slate-200' },
  
  // Borders
  { regex: /border-slate-900/g, replacement: 'border-slate-200' },
  { regex: /border-slate-800/g, replacement: 'border-slate-200' },
  { regex: /border-slate-700/g, replacement: 'border-slate-300' },
  
  // Text
  { regex: /text-slate-500/g, replacement: 'text-slate-500' },
  { regex: /text-slate-400/g, replacement: 'text-slate-500' },
  { regex: /text-slate-300/g, replacement: 'text-slate-600' },
  { regex: /text-slate-200/g, replacement: 'text-slate-800' },
  { regex: /text-slate-100/g, replacement: 'text-slate-900' },
  
  // Primary (Cyan to Indigo)
  { regex: /text-cyan-400/g, replacement: 'text-indigo-600' },
  { regex: /text-cyan-300/g, replacement: 'text-indigo-500' },
  { regex: /text-cyan-500/g, replacement: 'text-indigo-600' },
  { regex: /bg-cyan-950/g, replacement: 'bg-indigo-50' },
  { regex: /bg-cyan-900/g, replacement: 'bg-indigo-100' },
  { regex: /bg-cyan-600/g, replacement: 'bg-indigo-600' },
  { regex: /hover:bg-cyan-500/g, replacement: 'hover:bg-indigo-500' },
  { regex: /border-cyan-500/g, replacement: 'border-indigo-500' },
  { regex: /border-cyan-900/g, replacement: 'border-indigo-200' },
  { regex: /border-cyan-800/g, replacement: 'border-indigo-300' },
  
  // Custom tweaks
  // When a card has border and white bg, we should give it a shadow for a nice light theme look.
  { regex: /bg-white border border-slate-200/g, replacement: 'bg-white border border-slate-200 shadow-sm' },
  
  // Table rows hover
  { regex: /hover:bg-slate-800\/30/g, replacement: 'hover:bg-slate-50' },
  
  // Amber / Emerald borders to fit light theme
  { regex: /border-emerald-900/g, replacement: 'border-emerald-200' },
  { regex: /bg-emerald-950/g, replacement: 'bg-emerald-50' },
  { regex: /text-emerald-400/g, replacement: 'text-emerald-700' },
  
  { regex: /border-amber-900/g, replacement: 'border-amber-200' },
  { regex: /bg-amber-950/g, replacement: 'bg-amber-50' },
  { regex: /text-amber-400/g, replacement: 'text-amber-700' },
];

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk('src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;
  
  replacements.forEach(r => {
    content = content.replace(r.regex, r.replacement);
  });
  
  // Fix double shadows
  content = content.replace(/shadow-sm shadow-sm/g, 'shadow-sm');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
