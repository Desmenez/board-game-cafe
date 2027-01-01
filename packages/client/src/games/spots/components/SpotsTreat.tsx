import { useState } from 'react';
import { spotsTreatUrl } from '../art';

/** Treat count with its token art; plain text when the art is missing. */
export function SpotsTreat({ count, className }: { count: number; className: string }) {
  const url = spotsTreatUrl();
  const [failed, setFailed] = useState(false);

  return (
    <span className={className} aria-label={`ขนม ${count}`}>
      {url && !failed ? (
        <img src={url} alt="" aria-hidden onError={() => setFailed(true)} />
      ) : (
        <span>ขนม</span>
      )}
      {count}
    </span>
  );
}
