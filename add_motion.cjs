const fs = require('fs');

const appLayoutPath = 'src/components/layout/AppLayout.tsx';
let content = fs.readFileSync(appLayoutPath, 'utf8');

if (!content.includes("import { motion }")) {
  content = content.replace("import { Outlet } from 'react-router-dom';", "import { Outlet, useLocation } from 'react-router-dom';\nimport { motion, AnimatePresence } from 'motion/react';");
  
  // Wrap Outlet in AnimatePresence
  content = content.replace(
    "<Outlet />", 
    `          <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="h-full flex flex-col"
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>`
  );
  
  // Need to get location
  content = content.replace("const [sidebarOpen", "const location = useLocation();\n  const [sidebarOpen");
  
  // Fix the wrapper slightly so the h-full works
  content = content.replace('className="mx-auto max-w-7xl h-full flex flex-col"', 'className="mx-auto max-w-7xl h-full"');
  
  fs.writeFileSync(appLayoutPath, content, 'utf8');
  console.log("Added page transitions to AppLayout");
}
