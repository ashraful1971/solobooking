const DashCard = ({title, description, number, icon = null}) => {
  return (
    <div className="sb-bg-white sb-rounded-xl sb-border bg-card text-card-foreground sb-shadow-[0_0_50px_0_rgba(0,0,0,0.05)]">
      <div className="sb-p-6 sb-flex sb-flex-row sb-items-center sb-justify-between sb-space-y-0 sb-pb-2">
        <h3 className="sb-tracking-tight sb-text-sm sb-font-medium">
          {title}
        </h3>
        <div className="sb-text-3xl">{icon}</div>
      </div>
      <div className="sb-p-6 sb-pt-0">
        <div className="sb-text-2xl sb-font-bold">{number}</div>
        <p className="sb-text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
};

export default DashCard