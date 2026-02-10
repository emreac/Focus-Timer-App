import { Platform } from 'react-native';

let audioElement: any = null;
let nativeSound: any = null;

function generateAlarmDataUri(): string {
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
    const dataUri = generateAlarmDataUri();

    if (Platform.OS === 'web') {
      stopAlarm();
      audioElement = new Audio(dataUri);
      audioElement.volume = 1.0;
      audioElement.play().catch(() => {});
    } else {
      const { Audio } = require('expo-av');
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });

      if (nativeSound) {
        try { await nativeSound.unloadAsync(); } catch {}
        nativeSound = null;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: dataUri },
        { shouldPlay: true, volume: 1.0 }
      );
      nativeSound = sound;
      sound.setOnPlaybackStatusUpdate((status: any) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
          nativeSound = null;
        }
      });
    }
  } catch (e) {
    console.warn('Could not play alarm:', e);
  }
}

export async function stopAlarm(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (audioElement) {
        audioElement.pause();
        audioElement = null;
      }
    } else if (nativeSound) {
      await nativeSound.stopAsync();
      await nativeSound.unloadAsync();
      nativeSound = null;
    }
  } catch {}
}
