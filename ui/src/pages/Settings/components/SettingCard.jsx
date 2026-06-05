const SettingCard = ({icon, title, description, onClick}) => {
    return (
        <button onClick={onClick} className="bg-white flex text-left gap-4 border border-gray-200 shadow-[0_0_50px_0_rgba(0,0,0,0.05)] rounded-xl p-8">
            <div className="text-3xl mt-1.5">{icon}</div>
            <div>
                <div className="text-black font-medium text-xl">{title}</div>
                <div>{description}</div>
            </div>
        </button>
    )
}

export default SettingCard