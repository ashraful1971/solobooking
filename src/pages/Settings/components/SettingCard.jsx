const SettingCard = ({name, icon, title, description, onClick}) => {
    return (
        <button onClick={() => onClick(name)} className="sb-flex sb-text-left sb-gap-4 sb-shadow-[0px_2px_40px_0px_rgba(0,0,0,0.07)] sb-rounded sb-p-8">
            <div className="sb-text-3xl sb-mt-1.5">{icon}</div>
            <div>
                <div className="sb-text-black sb-font-medium sb-text-xl">{title}</div>
                <div>{description}</div>
            </div>
        </button>
    )
}

export default SettingCard