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
        <div className="w-full flex items-center justify-center fixed h-full left-0 right-0 top-0 bg-black/50 z-50">
          <ImSpinner10 className="relative text-white text-2xl animate-spin z-50" />
        </div>
      )}
      <>
        {isLoading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3]?.map((item) => (
              <Skeleton
                key={item}
                className="w-full h-28 gap-4 shadow-[0px_2px_40px_0px_rgba(0,0,0,0.07)] rounded p-8"
              />
            ))}
          </div>
        )}

        {!isLoading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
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
