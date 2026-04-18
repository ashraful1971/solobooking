const DashCard = ({title, description, number, icon = null}) => {
  return (
    <div className="bg-white rounded-xl border bg-card text-card-foreground shadow-[0_0_50px_0_rgba(0,0,0,0.05)]">
      <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
        <h3 className="tracking-tight text-sm font-medium">
          {title}
        </h3>
        <div className="text-3xl">{icon}</div>
      </div>
      <div className="p-6 pt-0">
        <div className="text-2xl font-bold">{number}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
};

export default DashCard