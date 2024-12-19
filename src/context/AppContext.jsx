const { createContext, useState } = require("@wordpress/element");

const AppContext = createContext();

export const AppContextProvider = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeRoute, setActiveRoute] = useState("dashboard");
  return (
    <AppContext.Provider value={{ isLoading, setIsLoading, activeRoute, setActiveRoute }}>
      {children}
    </AppContext.Provider>
  );
};

export default AppContext;
