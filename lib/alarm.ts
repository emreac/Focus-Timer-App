import { Audio } from 'expo-av';
import { Platform } from 'react-native';

let alarmSound: Audio.Sound | null = null;

async function generateAlarmBuffer(): Promise<string> {
  const sampleRate = 44100;
  const durationSec = 2;
  const numSamples = sampleRate * durationSec;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = numSamples * blockAlign;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  function writeString(offset: number, str: string) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const freqs = [880, 1100, 880, 1100];
  const beepDuration = 0.15;
  const pauseDuration = 0.1;
  const cycleDuration = beepDuration + pauseDuration;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const cycleIndex = Math.floor(t / cycleDuration) % freqs.length;
    const posInCycle = t % cycleDuration;
    const isBeep = posInCycle < beepDuration;

    let sample = 0;
    if (isBeep) {
      const freq = freqs[cycleIndex];
      const envelope = Math.min(1, posInCycle / 0.01) * Math.min(1, (beepDuration - posInCycle) / 0.01);
      sample = Math.sin(2 * Math.PI * freq * t) * 0.5 * envelope;
    }

    const intSample = Math.max(-32768, Math.min(32767, Math.floor(sample * 32767)));
    view.setInt16(44 + i * 2, intSample, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return 'data:audio/wav;base64,' + btoa(binary);
}

export async function playAlarm(): Promise<void> {
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
    });

    if (alarmSound) {
      await alarmSound.unloadAsync();
      alarmSound = null;
    }

    const dataUri = await generateAlarmBuffer();
    const { sound } = await Audio.Sound.createAsync(
      { uri: dataUri },
      { shouldPlay: true, volume: 1.0 }
    );
    alarmSound = sound;

    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        sound.unloadAsync();
        alarmSound = null;
      }
    });
  } catch (e) {
    console.warn('Could not play alarm:', e);
  }
}

export async function stopAlarm(): Promise<void> {
  if (alarmSound) {
    try {
      await alarmSound.stopAsync();
      await alarmSound.unloadAsync();
    } catch {}
    alarmSound = null;
  }
}
