import { PiSpeakerHigh } from 'react-icons/pi';
import { speak, speechSupported } from '../utils/sound.js';
import { notify } from '../utils/notify.js';
import { useSettings } from '../utils/settings.js';

export default function SpeakButton({ text, label = 'Listen', onPlay, disabled, rate, className = 'btn btn-outline' }) {
  const { speech } = useSettings();
  const click = () => {
    if (!speechSupported()) return notify('Text-to-speech is not supported in this browser.', 'error');
    if (!speech) return notify('Speech is turned off in Settings.', 'info');
    speak(text, { rate });
    onPlay?.();
  };
  return (
    <button type="button" className={className} onClick={click} disabled={disabled} aria-label={`${label}: pronounce the word`}>
      <PiSpeakerHigh /> {label}
    </button>
  );
}
