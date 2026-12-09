import { getPlatform } from '../utils/platforms';
import './PlatformLogo.css';

// Logo de una plataforma conocida (Netflix, Spotify...) dentro de una ficha cuadrada.
const PlatformLogo = ({ platformId, size = 44 }) => {
  const platform = getPlatform(platformId);
  if (!platform) return null;

  return (
    <span
      className={`platform-logo ${platform.wordmark ? 'is-wordmark' : ''}`}
      style={{
        width: size,
        height: size,
        ...(platform.wordmark ? { background: platform.color } : {})
      }}
      role="img"
      aria-label={platform.name}
      title={platform.name}
    >
      {platform.path ? (
        <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill={platform.color} aria-hidden="true">
          <path d={platform.path} />
        </svg>
      ) : (
        <span className="platform-wordmark" style={{ fontSize: size * 0.24 }}>
          {platform.wordmark}
        </span>
      )}
    </span>
  );
};

export default PlatformLogo;
