import TopMenuItem from "@/components/TopMenu/TopMenuItem";
import { useContext } from "@wordpress/element";
import AppContext from "@/context/AppContext";
import useGetRoutes from "@/hooks/useGetRoutes";

const TopMenu = () => {
  const routes = useGetRoutes()

  const context = useContext(AppContext)

  const routeKeys = Object.keys(routes);

  return (
    <div className="sb-mb-3 sb-space-x-2">
      {routeKeys?.map((key) => (
        <TopMenuItem key={key} onClick={() => context.setActiveRoute(key)} isActive={key === context.activeRoute} icon={routes[key]?.icon}>
          {routes[key]?.name}
        </TopMenuItem>
      ))}
    </div>
  );
};

export default TopMenu;
