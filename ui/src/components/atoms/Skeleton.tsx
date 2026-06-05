import type { CSSProperties } from 'react';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  radius?: number | string;
  style?: CSSProperties;
}

const Skeleton = ({ width = '100%', height = 16, radius = 6, style }: SkeletonProps) => (
  <div className="sb-skeleton" style={{ width, height, borderRadius: radius, ...style }} />
);

export default Skeleton;
