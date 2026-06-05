interface AvatarProps {
  name: string;
  size?: number;
}

const Avatar = ({ name, size = 32 }: AvatarProps) => {
  const hue = [...(name || 'U')].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const initials = (name || 'U')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      aria-label={name}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: `oklch(0.88 0.08 ${hue})`,
        color: `oklch(0.40 0.12 ${hue})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.35,
        fontWeight: 600,
        flexShrink: 0,
        userSelect: 'none',
        letterSpacing: '-0.01em',
      }}
    >
      {initials}
    </div>
  );
};

export default Avatar;
