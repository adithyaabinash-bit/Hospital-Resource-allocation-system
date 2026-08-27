const fs = require('fs');
const path = require('path');

const replacements = [
  // Add some scale and shadow transitions to cards
  { regex: /bg-white border border-zinc-200 shadow-sm/g, replacement: 'bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300' },
  { regex: /bg-white border border-zinc-200 rounded-lg/g, replacement: 'bg-white border border-zinc-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-300' },
  
  // Make buttons feel more interactive
  { regex: /bg-zinc-900 text-white/g, replacement: 'bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm' },
  { regex: /hover:bg-zinc-800 text-white/g, replacement: 'hover:bg-zinc-800 text-white' }, // clean up from earlier
  
  // Table rows fade nicely
  { regex: /hover:bg-zinc-50/g, replacement: 'hover:bg-zinc-50 transition-colors duration-200 cursor-default' },
  
  // Sidebar active state enhancement
  { regex: /shadow-sm ring-1 ring-zinc-200\/50/g, replacement: 'shadow-sm ring-1 ring-zinc-200/50 scale-[1.02] transform' },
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
  
  // Clean up potential duplicate classes
  content = content.replace(/shadow-sm shadow-sm/g, 'shadow-sm');
  content = content.replace(/transition-all duration-300 transition-all/g, 'transition-all duration-300');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
