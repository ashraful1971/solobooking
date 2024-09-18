import PageContainer from "@/components/PageContainer";
import UpdateSettingRecords from "@/components/UpdateSettingRecords";
import { getBaseURL } from "@/lib/utils";
import { useEffect, useState } from "@wordpress/element";

const Settings = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [fields, setFields] = useState(null);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    setFields([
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
        label: "Availability",
        type: "working_days",
        name: "availability",
        value: "",
        placeholder: "Set Availability",
      },
    ]);
  }, []);
  
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);

    const res = await fetch(
      `${getBaseURL()}/wp-json/solo-booking/v1/options`
    );

    const settingsArray = await res.json()
    const settingsObj = {}
    settingsArray?.forEach(item => {
      settingsObj[item.key] = item.value
    })

    setSettings(settingsObj || {});
    setIsLoading(false);
  };


  return (
    <PageContainer
      title={'Settings'}
      buttonComponent={
        settings !== null &&<UpdateSettingRecords
          title={'Availability'}
          description={'Set your availability'}
          resourceName={'options'}
          fields={fields}
          setFields={setFields}
          settings={settings}
          successCallback={null}
        />
      }
    ></PageContainer>
  );
};

export default Settings;
