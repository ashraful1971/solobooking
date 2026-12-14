import { ImSpinner8 } from 'react-icons/im';
import { Button as CoreButton } from './ui/button';

const Button = ( { children, disabled = false, loading = false } ) => {
	return (
		<CoreButton disabled={ disabled } className="flex items-center space-x-2">
			{ loading ? <ImSpinner8 className="animate-spin" /> : null } <span>{ children }</span>
		</CoreButton>
	);
};

export default Button;
