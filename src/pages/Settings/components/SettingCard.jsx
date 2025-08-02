const SettingCard = ({icon, title, description, onClick}) => {
    return (
        <button onClick={onClick} className="sb-bg-white sb-flex sb-text-left sb-gap-4 sb-border sb-border-gray-200 sb-shadow-[0_0_50px_0_rgba(0,0,0,0.05)] sb-rounded-xl sb-p-8">
            <div className="sb-text-3xl sb-mt-1.5">{icon}</div>
            <div>
                <div className="sb-text-black sb-font-medium sb-text-xl">{title}</div>
                <div>{description}</div>
            </div>
        </button>
    )
}

export default SettingCard