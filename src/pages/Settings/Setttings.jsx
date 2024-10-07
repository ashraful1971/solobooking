import PageContainer from "@/components/PageContainer";
import UpdateSettingRecords from "./components/UpdateSettingRecords";
import { getBaseURL } from "@/lib/utils";
import { useEffect, useState } from "@wordpress/element";
import SettingCard from "./components/SettingCard";
import { LuCalendarClock, LuCreditCard, LuSettings } from "react-icons/lu";
import { Skeleton } from "@/components/ui/skeleton";

const Settings = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [activeSheet, setActiveSheet] = useState(null);
  const [settings, setSettings] = useState(null);

  const allFields = {
    general: [
      {
        label: "Name",
        type: "text",
        name: "name",
        value: "",
        placeholder: "Enter the name",
      },
      {
        label: "Description",
        type: "textarea",
        name: "description",
        value: "",
        placeholder: "Write description",
      },
      {
        label: "Time Interval",
        type: "minute",
        name: "time_interval",
        value: "",
        placeholder: "Set Time Interval",
      },
      {
        label: "Buffer Time",
        type: "minute",
        name: "buffer",
        value: "",
        placeholder: "Set Buffer",
      },
    ],
    availability: [
      {
        label: "Availability",
        type: "working_days",
        name: "availability",
        value: "",
        interval: 15,
        placeholder: "Set Availability",
      },
      {
        label: "Custom Availability",
        type: "custom_availability",
        name: "custom_availability",
        value: "",
        interval: 15,
        placeholder: "Set Custom Availability",
      },
    ],
    payment: [],
  };

  const cards = [
    {
      name: "general",
      icon: <LuSettings />,
      title: "General",
      description:
        "You can update the buffer time, time interval etc from here.",
    },
    {
      name: "availability",
      icon: <LuCalendarClock />,
      title: "Availability",
      description: "You can update the availability from here.",
    },
    {
      name: "payment",
      icon: <LuCreditCard />,
      title: "Payment",
      description: "You can update the availability from here.",
    },
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);

    const res = await fetch(`${getBaseURL()}/wp-json/solo-booking/v1/options`);

    const settingsArray = await res.json();
    const settingsObj = {};
    settingsArray?.forEach((item) => {
      settingsObj[item.key] = item.value;
    });

    setSettings(settingsObj || {});
    setIsLoading(false);
  };

  const handleClick = (name) => {
    const activeCard = cards?.find((card) => card.name === name);
    setActiveSheet({
      title: activeCard?.title,
      description: activeCard?.description,
      fields: allFields[name],
    });
  };

  return (
    <PageContainer title={"Settings"}>
      <>
        {settings !== null && (
          <UpdateSettingRecords
            resourceName={"options"}
            activeSheet={activeSheet}
            setActiveSheet={setActiveSheet}
            settings={settings}
            successCallback={null}
          />
        )}

        {isLoading && (
          <div className="sb-grid md:sb-grid-cols-2 lg:sb-grid-cols-3 sb-gap-5">
            {[1,2,3]?.map((item) => (
              <Skeleton key={item} className="sb-w-full sb-h-28 sb-gap-4 sb-shadow-[0px_2px_40px_0px_rgba(0,0,0,0.07)] sb-rounded sb-p-8" />
            ))}
          </div>
        )}

        {!isLoading && (
          <div className="sb-grid md:sb-grid-cols-2 lg:sb-grid-cols-3 sb-gap-5">
            {cards?.map((card) => (
              <SettingCard
                key={card?.name}
                name={card?.name}
                icon={card?.icon}
                title={card?.title}
                description={card?.description}
                onClick={handleClick}
              />
            ))}
          </div>
        )}
      </>
    </PageContainer>
  );
};

export default Settings;
