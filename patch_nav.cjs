const fs = require('fs');

const path = 'src/components/layout/Navigation.tsx';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes("useAuth")) {
  // Imports
  content = content.replace(
    "import { cn } from '@/lib/utils';",
    "import { cn } from '@/lib/utils';\nimport { useAuth } from '@/store/AuthContext';"
  );
  content = content.replace(
    "Target\n} from 'lucide-react';",
    "Target,\n  LogOut,\n  User\n} from 'lucide-react';"
  );

  // TopNav
  content = content.replace(
    "export function TopNav({ onMenuClick }: { onMenuClick: () => void }) {",
    "export function TopNav({ onMenuClick }: { onMenuClick: () => void }) {\n  const { user, logout } = useAuth();"
  );
  
  // Inside TopNav, right after the SYSTEM_ONLINE span
  content = content.replace(
    '</span>\n          </div>\n        </div>',
    `</span>
          </div>
          
          <div className="h-4 w-px bg-zinc-200 mx-2 hidden sm:block"></div>
          
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-semibold text-zinc-900">{user?.name}</span>
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider">{user?.role}</span>
            </div>
            <div className="h-8 w-8 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200">
              <User className="h-4 w-4 text-zinc-600" />
            </div>
            <button 
              onClick={logout}
              className="p-1.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition-colors ml-1"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>`
  );

  fs.writeFileSync(path, content, 'utf8');
  console.log("Patched Navigation.tsx");
}
