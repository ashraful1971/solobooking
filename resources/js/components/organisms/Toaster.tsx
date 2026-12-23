import Icon from '@/components/atoms/Icon';
import {
	Toast,
	ToastDescription,
	ToastProvider,
	ToastTitle,
	ToastViewport,
} from '@/components/ui/toast';
import { useToast } from '@/components/ui/use-toast';

const Toaster = () => {
	const { toasts } = useToast();

	return (
		<ToastProvider duration={ 4000 }>
			{ toasts.map( ( { id, title, description, action, variant, ...props } ) => (
				<Toast key={ id } variant={ variant } { ...props }>
					<Icon
						name={ variant === 'destructive' ? 'alert' : 'check' }
						size={ 16 }
						className={ variant === 'destructive' ? 'text-white' : 'text-toast-icon' }
					/>
					<div className="grid gap-0.5">
						{ title && <ToastTitle>{ title }</ToastTitle> }
						{ description && <ToastDescription>{ description }</ToastDescription> }
					</div>
					{ action }
				</Toast>
			) ) }
			<ToastViewport />
		</ToastProvider>
	);
};

export default Toaster;
