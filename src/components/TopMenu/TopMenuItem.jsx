const TopMenuItem = ({children, icon, isActive = false, onClick}) => {
    return <button onClick={onClick} className={`sb-text-base sb-inline-flex sb-rounded-md sb-items-center sb-justify-between sb-space-x-2 sb-px-3 sb-py-2 ${isActive ? 'sb-bg-white sb-shadow' : 'sb-bg-transparent'} hover:sb-bg-white/50 hover:sb-shadow sb-transition-all`}>
        {icon} <span>{children}</span>
    </button>
}

export default TopMenuItem