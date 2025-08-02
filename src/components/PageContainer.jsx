import { PlusIcon } from "@radix-ui/react-icons";
import { Button } from "@/components/ui/button";

const PageContainer = ({ title, buttonText, buttonComponent, children }) => {
  return (
    <>
      <div className="sb-flex sb-items-center sb-justify-between sb-bg-white sb-p-4 -sb-ml-5 sb-px-14">
        <div className="sb-font-bold sb-uppercase sb-text-lg">SoloBooking</div>
        <button className="sb-px-4 sb-py-2 sb-rounded-md sb-bg-black/10 sb-text-black">Learn More</button>
      </div>
      
      <div className="sb-ml-0 sb-m-5">
        <div className="sb-rounded sb-p-8">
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
