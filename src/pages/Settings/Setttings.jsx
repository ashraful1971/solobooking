import PageContainer from "@/components/PageContainer";
import { Skeleton } from "@/components/ui/skeleton";
import useFetchOption from "@/hooks/useFetchOption";
import GeneralSetting from "./components/GeneralSetting";
import AvailabilitySetting from "./components/AvailabilitySetting";
import PaymentSetting from "./components/PaymentSetting";
import { ImSpinner10 } from "react-icons/im";

const Settings = () => {
  const { isLoading, settings, invalidateState } = useFetchOption();

  return (
    <PageContainer title={"Settings"}>
      {isLoading && (
        <div className="sb-w-full sb-flex sb-items-center sb-justify-center sb-fixed sb-h-full sb-left-0 sb-right-0 sb-top-0 sb-bg-black/50 sb-z-50">
          <ImSpinner10 className="sb-relative sb-text-white sb-text-2xl sb-animate-spin sb-z-50" />
        </div>
      )}
      <>
        {isLoading && (
          <div className="sb-grid md:sb-grid-cols-2 lg:sb-grid-cols-3 sb-gap-5">
            {[1, 2, 3]?.map((item) => (
              <Skeleton
                key={item}
                className="sb-w-full sb-h-28 sb-gap-4 sb-shadow-[0px_2px_40px_0px_rgba(0,0,0,0.07)] sb-rounded sb-p-8"
              />
            ))}
          </div>
        )}

        {!isLoading && (
          <div className="sb-grid md:sb-grid-cols-2 lg:sb-grid-cols-3 sb-gap-5">
            <GeneralSetting settings={settings} invalidateSettingState={invalidateState} resourceName={"options"} />
            <AvailabilitySetting settings={settings} invalidateSettingState={invalidateState} resourceName={"options"} />
            <PaymentSetting settings={settings} invalidateSettingState={invalidateState} resourceName={"options"} />
          </div>
        )}
      </>
    </PageContainer>
  );
};

export default Settings;
