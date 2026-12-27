import { __ } from '@wordpress/i18n';
import Skeleton from '@/components/atoms/Skeleton';
import { LoadingState } from '@/components/molecules/StateViews';

const SettingsSkeleton = () => (
	<LoadingState label={ __( 'Loading settings…', 'solo-booking' ) }>
		<div className="sb-settings">
			<div className="sb-settings-nav rounded-panel bg-surface shadow-panel outline-1 outline-outline">
				<Skeleton height={ 38 } radius={ 9 } />
				<div className="mt-6 grid gap-3">
					{ [ 0, 1, 2, 3, 4, 5, 6 ].map( row => (
						<Skeleton key={ row } height={ 22 } radius={ 7 } />
					) ) }
				</div>
			</div>
			<div className="sb-settings-editor rounded-panel bg-surface shadow-panel outline-1 outline-outline">
				<div className="sb-settings-hero">
					<Skeleton width="30%" height={ 22 } />
					<Skeleton width="45%" height={ 12 } className="mt-3" />
				</div>
				<div className="sb-settings-contents grid gap-5 py-7">
					<Skeleton width="25%" height={ 14 } />
					<div className="sb-settings-pair">
						<Skeleton height={ 39 } radius={ 9 } />
						<Skeleton height={ 39 } radius={ 9 } />
					</div>
					<Skeleton height={ 86 } radius={ 9 } />
				</div>
			</div>
		</div>
	</LoadingState>
);

export default SettingsSkeleton;
