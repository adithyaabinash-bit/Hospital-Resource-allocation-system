const fs = require('fs');
const path = require('path');

const replacements = [
  // Fix dark mode remnants (bg-zinc-950, bg-zinc-900, etc.)
  { regex: /bg-zinc-950\/60/g, replacement: 'bg-white shadow-sm' },
  { regex: /bg-zinc-900\/90/g, replacement: 'bg-zinc-50' },
  { regex: /bg-zinc-900\/80/g, replacement: 'bg-zinc-100' },
  { regex: /bg-zinc-900\/60/g, replacement: 'bg-zinc-50' },
  { regex: /bg-zinc-900\/50/g, replacement: 'bg-zinc-50' },
  
  // Table rows hover from zinc-800/20 to zinc-100
  { regex: /hover:bg-zinc-800\/20/g, replacement: 'hover:bg-zinc-100' },
  { regex: /hover:bg-zinc-800\/30/g, replacement: 'hover:bg-zinc-100' },
  
  // Borders
  { regex: /border-zinc-800/g, replacement: 'border-zinc-200' },
  { regex: /border-zinc-850/g, replacement: 'border-zinc-200' },
  { regex: /border-zinc-700/g, replacement: 'border-zinc-300' },
  
  // Text colors
  { regex: /text-zinc-100/g, replacement: 'text-zinc-900' },
  { regex: /text-zinc-200/g, replacement: 'text-zinc-800' },
  { regex: /text-zinc-300/g, replacement: 'text-zinc-700' },
  { regex: /text-zinc-400/g, replacement: 'text-zinc-600' },
  // text-zinc-500 is ok
  // Wait, let's just make sure we don't mess up buttons. 
  // Buttons usually have bg-zinc-900 text-white. 
  // The above text-zinc replacements are safe.
  
  // Specific badges that look bad:
  { regex: /bg-emerald-900\/80 text-emerald-300/g, replacement: 'bg-emerald-100 text-emerald-800' },
  { regex: /bg-emerald-50 text-emerald-300/g, replacement: 'bg-emerald-100 text-emerald-800' },
  { regex: /border-emerald-600/g, replacement: 'border-emerald-300' },
  { regex: /border-emerald-700/g, replacement: 'border-emerald-300' },
  { regex: /bg-emerald-50 text-emerald-700/g, replacement: 'bg-emerald-100 text-emerald-800' },
  
  { regex: /bg-amber-900\/80 text-amber-300/g, replacement: 'bg-amber-100 text-amber-800' },
  { regex: /bg-rose-950\/30/g, replacement: 'bg-rose-50' },
  { regex: /border-rose-800/g, replacement: 'border-rose-200' },
  { regex: /text-rose-300/g, replacement: 'text-rose-700' },
  
  // Some other random inputs/cards:
  { regex: /bg-zinc-950/g, replacement: 'bg-white' },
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
  
  // Protect primary buttons so they don't break
  // They use `bg-zinc-900 text-white`
  // Actually we only replaced bg-zinc-900/90, not bg-zinc-900 without opacity. So bg-zinc-900 is safe.
  
  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
