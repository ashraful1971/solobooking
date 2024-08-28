const { createContext, useState } = require("@wordpress/element");

const AppContext = createContext();

export const AppContextProvider = ({ children }) => {
  const [activeRoute, setActiveRoute] = useState("dashboard");
  return (
    <AppContext.Provider value={{ activeRoute, setActiveRoute }}>
      {children}
    </AppContext.Provider>
  );
};

export default AppContext;
