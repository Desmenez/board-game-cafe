import { Volume2, VolumeX } from 'lucide-react';
export function GameSoundButton({ sound, mute }: { sound: boolean; mute: () => void }) {
  return (
    <button
      type="button"
      aria-label={sound ? 'ปิดเสียง' : 'เปิดเสียง'}
      aria-pressed={sound}
      onClick={mute}
    >
      {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  );
}
