import TopMenu from "@/components/TopMenu/TopMenu";
import { PlusIcon } from "@radix-ui/react-icons";
import { Button } from "@/components/ui/button";

const PageContainer = ({ title, buttonText, buttonComponent, children }) => {
  return (
    <>
      <div className="sb-ml-0 sb-m-5">
        <TopMenu />

        <div className="sb-bg-white sb-rounded sb-p-8">
          <div className="sb-flex sb-justify-between sb-items-center sb-pb-6">
            <h1 className="sb-text-2xl sb-font-bold">{title}</h1>
            {buttonText ? (
              <Button>
                <PlusIcon className="sb-mr-2" /> {buttonText}
              </Button>
            ) : (
              buttonComponent
            )}
          </div>
          {children}
        </div>
      </div>
    </>
  );
};

export default PageContainer;
