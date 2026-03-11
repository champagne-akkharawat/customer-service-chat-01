import { NavSidebar } from './NavSidebar';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex h-screen w-full overflow-hidden">
      <NavSidebar />
      {/* Main content area offset by sidebar width */}
      <div className="flex flex-1 flex-row overflow-hidden pl-[52px]">
        {children}
      </div>
    </div>
  );
}
