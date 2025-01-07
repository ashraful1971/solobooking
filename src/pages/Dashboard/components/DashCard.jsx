const DashCard = ({title, number}) => {
  return (
    <div className="sb-rounded-xl sb-border bg-card text-card-foreground sb-shadow">
      <div className="sb-p-6 sb-flex sb-flex-row sb-items-center sb-justify-between sb-space-y-0 sb-pb-2">
        <h3 className="sb-tracking-tight sb-text-sm sb-font-medium">
          {title}
        </h3>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          className="sb-h-4 sb-w-4 text-muted-foreground"
        >
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
        </svg>
      </div>
      <div className="sb-p-6 sb-pt-0">
        <div className="sb-text-2xl sb-font-bold">{number}</div>
        <p className="sb-text-xs text-muted-foreground">+20.1% from last month</p>
      </div>
    </div>
  );
};

export default DashCard