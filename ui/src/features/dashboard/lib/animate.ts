const EASE = 'cubic-bezier(.22,.72,.25,1)';

/**
 * Web Animations helper that is a no-op for reduced motion or missing elements.
 * @param node
 * @param frames
 * @param duration
 * @param delay
 * @param reduced
 */
export const move = (
	node: Element | null | undefined,
	frames: Keyframe[],
	duration: number,
	delay: number,
	reduced: boolean,
): Animation | undefined => {
	if ( ! node || reduced || typeof node.animate !== 'function' ) {
		return undefined;
	}
	return node.animate( frames, { duration, delay, easing: EASE, fill: 'backwards' } );
};

export const slide = ( direction: number ): Keyframe[] => [
	{ opacity: 0.12, transform: `translateX(${ direction }px)` },
	{ opacity: 1, transform: 'none' },
];
