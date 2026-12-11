// src/services/biometricService.ts
// Akses Native Biometrik (Sidik Jari / Face ID / Passcode) via expo-local-authentication

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

const BIOMETRIC_LOCK_KEY = '@ndangtangi_biometric_lock_v1';

export interface BiometricCapabilities {
  hasHardware: boolean;
  isEnrolled: boolean;
  supportedLabels: string[];
  primaryLabel: string;
}

export interface BiometricAuthResult {
  success: boolean;
  message: string;
}

type LockListener = (enabled: boolean) => void;
const listeners = new Set<LockListener>();

export function subscribeBiometricPreference(listener: LockListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function mapAuthTypeToLabel(type: LocalAuthentication.AuthenticationType): string {
  switch (type) {
    case LocalAuthentication.AuthenticationType.FINGERPRINT:
      return 'Sidik Jari';
    case LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION:
      return 'Face ID / Wajah';
    case LocalAuthentication.AuthenticationType.IRIS:
      return 'Pemindai Iris';
    default:
      return 'Biometrik Perangkat';
  }
}
//me
export async function getBiometricCapabilities(): Promise<BiometricCapabilities> {
  if (Platform.OS === 'web') {
    return {
      hasHardware: false,
      isEnrolled: false,
      supportedLabels: [],
      primaryLabel: 'Tidak tersedia di Web',
    };
  }

  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = hasHardware ? await LocalAuthentication.isEnrolledAsync() : false;
    const types = hasHardware
      ? await LocalAuthentication.supportedAuthenticationTypesAsync()
      : [];

    const supportedLabels = types.map(mapAuthTypeToLabel);
    const primaryLabel =
      supportedLabels[0] ?? (hasHardware ? 'Kunci Layar Perangkat' : 'Tidak Didukung');

    return {
      hasHardware,
      isEnrolled,
      supportedLabels,
      primaryLabel,
    };
  } catch {
    return {
      hasHardware: false,
      isEnrolled: false,
      supportedLabels: [],
      primaryLabel: 'Tidak Didukung',
    };
  }
}

export async function authenticateWithBiometrics(
  promptMessage: string = 'Verifikasi identitas untuk membuka NdangTangi'
): Promise<BiometricAuthResult> {
  if (Platform.OS === 'web') {
    return {
      success: false,
      message: 'Autentikasi biometrik hanya tersedia di perangkat Android atau iOS.',
    };
  }

  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Batal',
      fallbackLabel: 'Gunakan Sandi HP',
      disableDeviceFallback: false,
    });

    if (result.success) {
      return {
        success: true,
        message: 'Verifikasi biometrik berhasil.',
      };
    }

    if (result.error === 'user_cancel' || result.error === 'system_cancel') {
      return {
        success: false,
        message: 'Verifikasi dibatalkan oleh pengguna.',
      };
    }

    if (result.error === 'not_enrolled') {
      return {
        success: false,
        message: 'Belum ada sidik jari atau kunci layar yang terdaftar di perangkat ini.',
      };
    }

    return {
      success: false,
      message: 'Verifikasi biometrik gagal. Silakan coba lagi.',
    };
  } catch {
    return {
      success: false,
      message: 'Gagal mengakses sensor biometrik perangkat.',
    };
  }
}

export async function getBiometricLockEnabled(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(BIOMETRIC_LOCK_KEY);
    return raw === 'true';
  } catch {
    return false;
  }
}

export async function setBiometricLockEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(BIOMETRIC_LOCK_KEY, enabled ? 'true' : 'false');
  listeners.forEach((listener) => listener(enabled));
}
