import type { Settings } from '@/types/api';

export interface SettingsPanelProps {
	settings: Settings;
	onChange: ( key: string, value: string ) => void;
	onSave: () => void;
	isLoading: boolean;
}
