const fs = require('fs');
const path = require('path');

const replacements = [
  // Switch slate to zinc for neutral professional tone
  { regex: /slate-/g, replacement: 'zinc-' },
  
  // Indigo (current primary) to zinc-900 (black/monochrome primary)
  { regex: /bg-indigo-600/g, replacement: 'bg-zinc-900 text-white' },
  { regex: /hover:bg-indigo-500/g, replacement: 'hover:bg-zinc-800 text-white' },
  { regex: /text-indigo-600/g, replacement: 'text-zinc-900 font-medium' },
  { regex: /text-indigo-500/g, replacement: 'text-zinc-700' },
  { regex: /bg-indigo-50/g, replacement: 'bg-zinc-50' },
  { regex: /bg-indigo-100/g, replacement: 'bg-zinc-100' },
  { regex: /border-indigo-500/g, replacement: 'border-zinc-900' },
  { regex: /border-indigo-200/g, replacement: 'border-zinc-200' },
  { regex: /border-indigo-300/g, replacement: 'border-zinc-300' },
  { regex: /ring-indigo-500/g, replacement: 'ring-zinc-900' },
  
  // Clean up text-white duplicates
  { regex: /text-white text-white/g, replacement: 'text-white' },
  
  // Flatten shadows for a more grounded, high-end look
  { regex: /shadow-lg/g, replacement: 'shadow-sm' },
  { regex: /shadow-md/g, replacement: 'shadow-sm' },
  
  // Card specific border rounding
  { regex: /rounded-xl/g, replacement: 'rounded-lg' },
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

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
