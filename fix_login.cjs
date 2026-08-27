const fs = require('fs');
const path = 'src/pages/Login.tsx';
let content = fs.readFileSync(path, 'utf8');

// Replace CardDescription import with just the standard elements
content = content.replace("import { Card, CardContent, CardHeader, CardTitle, CardDescription }", "import { Card, CardContent, CardHeader, CardTitle }");

// Replace the CardDescription component usage
content = content.replace(
  "<CardDescription>Choose your access level to enter the workspace.</CardDescription>",
  '<p className="text-sm text-zinc-500 mt-1.5">Choose your access level to enter the workspace.</p>'
);

fs.writeFileSync(path, content, 'utf8');
console.log("Fixed Login.tsx");
