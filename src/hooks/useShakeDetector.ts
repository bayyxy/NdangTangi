import { useEffect, useRef, useState } from 'react';
import { Accelerometer } from 'expo-sensors';

const SHAKE_THRESHOLD = 1.6; // Batas percepatan guncangan (g-force delta)
const SAMPLE_RATE = 100; // Interval pembacaan sensor (ms)

interface UseShakeDetectorOptions {
  onShake?: () => void;
  enabled?: boolean;
}

export function useShakeDetector({ onShake, enabled = true }: UseShakeDetectorOptions = {}) {
  const [shaking, setShaking] = useState(false);
  const [sensorAvailable, setSensorAvailable] = useState<boolean>(true);
  const lastReading = useRef({ x: 0, y: 0, z: 0 });
  const subscriptionRef = useRef<{ remove: () => void } | null>(null);
  const onShakeRef = useRef(onShake);

  useEffect(() => {
    onShakeRef.current = onShake;
  }, [onShake]);

  useEffect(() => {
    let active = true;

    if (!enabled) {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      return;
    }

    Accelerometer.isAvailableAsync()
      .then((available) => {
        if (!active) return;
        setSensorAvailable(available);
        if (!available) return;

        Accelerometer.setUpdateInterval(SAMPLE_RATE);
        subscriptionRef.current = Accelerometer.addListener(({ x, y, z }) => {
          const prev = lastReading.current;
          const delta = Math.sqrt(
            Math.pow(x - prev.x, 2) + Math.pow(y - prev.y, 2) + Math.pow(z - prev.z, 2)
          );
          lastReading.current = { x, y, z };

          if (delta > SHAKE_THRESHOLD) {
            setShaking(true);
            onShakeRef.current?.();
          } else {
            setShaking(false);
          }
        });
      })
      .catch(() => {
        if (active) setSensorAvailable(false);
      });

    return () => {
      active = false;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, [enabled]);

  return { shaking, sensorAvailable };
}
