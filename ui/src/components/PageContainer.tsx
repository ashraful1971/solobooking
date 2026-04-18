import type { ReactNode } from 'react';

interface PageContainerProps {
  title: string;
  buttonText?: string;
  buttonComponent?: ReactNode;
  children: ReactNode;
}

const PageContainer = ({ title, buttonComponent, children }: PageContainerProps) => {
  return (
    <>
      <div className="flex items-center justify-between bg-white p-4 -ml-5 px-14">
        <div className="font-bold uppercase text-lg">SoloBooking</div>
        <button className="px-4 py-2 rounded-md bg-black/10 text-black">Learn More</button>
      </div>

      <div className="ml-0 m-5">
        <div className="rounded p-8">
          <div className="flex justify-between items-center pb-6">
            <h1 className="text-2xl font-bold">{title}</h1>
            {buttonComponent}
          </div>
          {children}
        </div>
      </div>
    </>
  );
};

export default PageContainer;
