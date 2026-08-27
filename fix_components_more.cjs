const fs = require('fs');
const path = require('path');

const replacements = [
  // Fix background opacities that missed earlier
  { regex: /bg-zinc-900\/70/g, replacement: 'bg-zinc-50' },
  { regex: /bg-zinc-900\/40/g, replacement: 'bg-zinc-50' },
  
  // Fix weird button text replacements
  { regex: /hover:bg-zinc-800 text-white text-zinc-950 font-bold text-xs gap-1\.5/g, replacement: 'text-white text-xs gap-1.5' },
  { regex: /hover:bg-zinc-800 text-white text-zinc-950 font-bold text-xs gap-1/g, replacement: 'text-white text-xs gap-1' },
  
  // Fix inputs/selects that got left with bg-zinc-900 but have text-zinc-800
  { regex: /bg-zinc-900 border border-zinc-300 rounded text-center text-zinc-800/g, replacement: 'bg-white border border-zinc-300 rounded text-center text-zinc-900 shadow-sm' },
  { regex: /bg-zinc-900 border border-zinc-300 rounded text-xs text-zinc-800/g, replacement: 'bg-white border border-zinc-300 rounded text-xs text-zinc-900 shadow-sm' },
  { regex: /rounded border-zinc-300 text-cyan-600 focus:ring-cyan-500 bg-zinc-900/g, replacement: 'rounded border-zinc-300 text-cyan-600 focus:ring-cyan-500 bg-white' },
  { regex: /bg-zinc-900 border border-zinc-300 text-xs text-zinc-800 hover:bg-zinc-800/g, replacement: 'bg-white border border-zinc-300 text-xs text-zinc-900 hover:bg-zinc-50' },
  
  { regex: /bg-zinc-900/g, replacement: 'bg-zinc-900' }, // Just to check what else is there... ah wait, can't do that.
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
