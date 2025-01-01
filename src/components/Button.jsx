import { ImSpinner8 } from "react-icons/im"
import { Button as CoreButton } from "./ui/button"

const Button = ({ children, disabled=false, loading=false }) => {
    return <CoreButton disabled={disabled} className="sb-flex sb-items-center sb-space-x-2">{loading ? <ImSpinner8 className="sb-animate-spin" /> : null} <span>{children}</span></CoreButton>
}

export default Button;