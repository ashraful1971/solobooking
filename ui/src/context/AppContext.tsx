import { createContext, useContext, useState } from '@wordpress/element';

interface AppContextValue {
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  activeRoute: string;
  setActiveRoute: (route: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppContextProvider = ({ children }: { children: React.ReactNode }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeRoute, setActiveRoute] = useState('dashboard');

  return (
    <AppContext.Provider value={{ isLoading, setIsLoading, activeRoute, setActiveRoute }}>
      {children}
    </AppContext.Provider>
  );
};

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppContextProvider');
  return ctx;
}

export default AppContext;
