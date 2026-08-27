const fs = require('fs');

const path = 'src/pages/Dashboard.tsx';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes("import { motion }")) {
  content = content.replace("import React from 'react';", "import React from 'react';\nimport { motion } from 'motion/react';");
  
  // Wrap main grid children in motion elements
  // We'll replace the main containers
  content = content.replace(
    'className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6"',
    'className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6"\n          initial={{ opacity: 0, y: 10 }}\n          animate={{ opacity: 1, y: 0 }}\n          transition={{ duration: 0.3, staggerChildren: 0.1 }}'
  );
  
  // If we can't reliably do that via regex, let's just make the whole dashboard fade in slowly
  content = content.replace(
    '<div className="h-full flex flex-col">',
    '<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="h-full flex flex-col">'
  );
  
  // change the closing tag too
  content = content.replace(
    /<\/div>\n    <\/div>\n  \);\n}/,
    '</div>\n    </motion.div>\n  );\n}'
  );
  
  fs.writeFileSync(path, content, 'utf8');
  console.log("Added motion to Dashboard");
}
