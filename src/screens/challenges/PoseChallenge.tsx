// src/screens/challenges/PoseChallenge.tsx
// Tantangan Kamera: Mendeteksi pengguna berdiri dan menggerakkan tangan naik (di atas bahu) & turun berulang 5–10 detik

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { getDifficultyConfig } from '../../utils/helpers';
import { COLORS, RADIUS } from '../../constants/theme';

interface Props {
  difficulty: 'easy' | 'medium' | 'hard';
  onComplete: () => void;
}

type ArmPhase = 'unknown' | 'up' | 'down';

interface PoseMessage {
  type: 'ready' | 'pose' | 'error';
  standing?: boolean;
  armPhase?: ArmPhase;
  message?: string;
}

// HTML tersembunyi menjalankan TensorFlow.js MoveNet untuk mendeteksi pose tubuh (bahu, pinggul, pergelangan tangan)
const POSE_DETECTOR_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection@2.1.3/dist/pose-detection.min.js"></script>
</head>
<body>
  <img id="frame" style="display:none;" />
  <script>
    let detector = null;
    let busy = false;

    function send(obj) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }

    async function init() {
      try {
        await tf.ready();
        detector = await poseDetection.createDetector(
          poseDetection.SupportedModels.MoveNet,
          { modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING }
        );
        send({ type: 'ready' });
      } catch (err) {
        send({ type: 'error', message: String(err) });
      }
    }

    function getKp(keypoints, name) {
      return keypoints.find((k) => k.name === name);
    }

    async function analyzeBase64(b64) {
      if (!detector || busy) return;
      busy = true;
      try {
        const img = document.getElementById('frame');
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = 'data:image/jpeg;base64,' + b64;
        });

        const poses = await detector.estimatePoses(img);
        if (!poses || poses.length === 0) {
          send({ type: 'pose', standing: false, armPhase: 'unknown' });
          busy = false;
          return;
        }

        const kps = poses[0].keypoints;
        const ls = getKp(kps, 'left_shoulder');
        const rs = getKp(kps, 'right_shoulder');
        const lh = getKp(kps, 'left_hip');
        const rh = getKp(kps, 'right_hip');
        const lw = getKp(kps, 'left_wrist');
        const rw = getKp(kps, 'right_wrist');

        const shoulder = (ls && ls.score >= 0.25) ? ls : (rs && rs.score >= 0.25 ? rs : null);
        const hip = (lh && lh.score >= 0.25) ? lh : (rh && rh.score >= 0.25 ? rh : null);

        // Berdiri: bahu dan pinggul sama-sama terlihat dengan posisi pinggul di bawah bahu
        const standing = Boolean(shoulder && hip && (hip.y - shoulder.y) > 25);

        let armPhase = 'unknown';
        if (shoulder) {
          const shoulderY = (ls && rs && ls.score >= 0.2 && rs.score >= 0.2)
            ? (ls.y + rs.y) / 2
            : shoulder.y;

          const leftUp = lw && lw.score >= 0.2 && lw.y < shoulderY - 8;
          const rightUp = rw && rw.score >= 0.2 && rw.y < shoulderY - 8;
          const leftDown = !lw || lw.score < 0.2 || lw.y > shoulderY + 12;
          const rightDown = !rw || rw.score < 0.2 || rw.y > shoulderY + 12;

          if (leftUp || rightUp) {
            armPhase = 'up';
          } else if (leftDown && rightDown) {
            armPhase = 'down';
          }
        }

        send({ type: 'pose', standing, armPhase });
      } catch (err) {
        send({ type: 'error', message: String(err) });
      } finally {
        busy = false;
      }
    }

    document.addEventListener('message', (e) => analyzeBase64(e.data));
    window.addEventListener('message', (e) => analyzeBase64(e.data));
    init();
  </script>
</body>
</html>`;

export default function PoseChallenge({ difficulty, onComplete }: Props) {
  const config = getDifficultyConfig(difficulty);
  const total = config.poseDuration;

  const [permission, requestPermission] = useCameraPermissions();
  const [modelReady, setModelReady] = useState(false);
  const [modelError, setModelError] = useState(false);
  const [standing, setStanding] = useState(false);
  const [armPhase, setArmPhase] = useState<ArmPhase>('unknown');
  const [isMoving, setIsMoving] = useState(false);
  const [repCount, setRepCount] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const cameraRef = useRef<CameraView>(null);
  const webViewRef = useRef<WebView | null>(null);
  const lastPhaseRef = useRef<ArmPhase>('unknown');
  const movingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const captureIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const capturingRef = useRef(false);
  const completedRef = useRef(false);

  const triggerActiveWindow = useCallback(() => {
    if (movingTimerRef.current) {
      clearTimeout(movingTimerRef.current);
      movingTimerRef.current = null;
    }
    setIsMoving(true);
    movingTimerRef.current = setTimeout(() => {
      setIsMoving(false);
    }, 1500);
  }, []);

  const handleWebViewMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data) as PoseMessage;
        if (msg.type === 'ready') {
          setModelReady(true);
          setModelError(false);
          return;
        }
        if (msg.type === 'error') {
          setModelError(true);
          return;
        }
        if (msg.type === 'pose') {
          const isStand = Boolean(msg.standing);
          const nextPhase = msg.armPhase ?? 'unknown';
          setStanding(isStand);
          setArmPhase(nextPhase);

          if (isStand && nextPhase !== 'unknown') {
            const prev = lastPhaseRef.current;
            if ((prev === 'down' && nextPhase === 'up') || (prev === 'up' && nextPhase === 'down')) {
              setRepCount((r) => r + 1);
              triggerActiveWindow();
            } else if (nextPhase === 'up' && prev === 'unknown') {
              triggerActiveWindow();
            }
            lastPhaseRef.current = nextPhase;
          }
        }
      } catch {
        // Abaikan pesan yang tidak valid
      }
    },
    [triggerActiveWindow]
  );

  // Ambil frame kamera depan secara periodik untuk dianalisis MoveNet
  useEffect(() => {
    if (Platform.OS === 'web' || !permission?.granted || !modelReady || modelError) {
      return;
    }

    captureIntervalRef.current = setInterval(async () => {
      if (capturingRef.current || !cameraRef.current || !webViewRef.current) return;
      capturingRef.current = true;
      try {
        const photo = await cameraRef.current.takePictureAsync({
          base64: true,
          quality: 0.15,
          shutterSound: false,
          skipProcessing: true,
        });
        if (photo?.base64) {
          webViewRef.current.postMessage(photo.base64);
        }
      } catch {
        // Abaikan frame yang gagal diambil
      } finally {
        capturingRef.current = false;
      }
    }, 380);

    return () => {
      if (captureIntervalRef.current) {
        clearInterval(captureIntervalRef.current);
        captureIntervalRef.current = null;
      }
    };
  }, [permission?.granted, modelReady, modelError]);

  // Timer progres bertambah selama gerakan naik-turun terdeteksi
  useEffect(() => {
    if (isMoving) {
      progressIntervalRef.current = setInterval(() => {
        setElapsed((prev) => Math.min(prev + 0.1, total));
      }, 100);
    } else if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    };
  }, [isMoving, total]);

  // Bersihkan timer saat unmount
  useEffect(() => {
    return () => {
      if (movingTimerRef.current) {
        clearTimeout(movingTimerRef.current);
        movingTimerRef.current = null;
      }
    };
  }, []);

  // Selesaikan tantangan tepat satu kali
  useEffect(() => {
    if (elapsed >= total && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [elapsed, total, onComplete]);

  const handleManualStep = () => {
    setStanding(true);
    const next: ArmPhase = armPhase === 'up' ? 'down' : 'up';
    setArmPhase(next);
    setRepCount((r) => r + 1);
    triggerActiveWindow();
  };

  const progress = Math.min(elapsed / total, 1);
  const remaining = Math.max(0, total - elapsed).toFixed(1);
  const showEmulatorFallback =
    Platform.OS === 'web' || modelError || (permission !== null && !permission.granted);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.missionTag}>Misi: Berdiri &amp; Ayun Tangan</Text>
        <Text style={styles.counterText}>{remaining}s</Text>
        <Text style={styles.subtitle}>
          Berdiri di depan kamera, angkat tangan di atas bahu lalu turunkan berulang ({repCount}x)
        </Text>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      {/* Preview Kamera / Izin */}
      <View style={styles.cameraCard}>
        {!permission ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.accentText} />
            <Text style={styles.helperText}>Memeriksa izin kamera...</Text>
          </View>
        ) : !permission.granted ? (
          <View style={styles.centerBox}>
            <Ionicons name="camera-outline" size={38} color={COLORS.accentText} />
            <Text style={styles.helperTitle}>Izin Kamera Diperlukan</Text>
            <Text style={styles.helperText}>
              Izinkan akses kamera depan untuk mendeteksi posisi berdiri dan gerakan tangan.
            </Text>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={requestPermission}
              activeOpacity={0.85}
            >
              <Text style={styles.actionBtnText}>Izinkan Kamera</Text>
            </TouchableOpacity>
          </View>
        ) : Platform.OS === 'web' ? (
          <View style={styles.centerBox}>
            <Ionicons name="videocam-off-outline" size={38} color={COLORS.textSecondary} />
            <Text style={styles.helperTitle}>Mode Web / Emulator</Text>
            <Text style={styles.helperText}>
              Gunakan perangkat Android/iOS fisik untuk deteksi pose kamera langsung.
            </Text>
          </View>
        ) : (
          <>
            <CameraView
              ref={cameraRef}
              style={styles.cameraPreview}
              facing="front"
              animateShutter={false}
            />

            {/* Overlay Status Pose */}
            <View style={styles.overlayTop}>
              <View style={[styles.statusBadge, standing ? styles.badgeOk : styles.badgeWarn]}>
                <Ionicons
                  name={standing ? 'body' : 'body-outline'}
                  size={13}
                  color={standing ? COLORS.success : COLORS.warning}
                />
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: standing ? COLORS.success : COLORS.warning },
                  ]}
                >
                  {standing ? 'Berdiri Terdeteksi' : 'Mundur agar bahu & pinggul terlihat'}
                </Text>
              </View>
            </View>

            <View style={styles.overlayBottom}>
              <View style={[styles.phasePill, isMoving && styles.phasePillActive]}>
                <Text style={styles.phaseText}>
                  {!modelReady && !modelError
                    ? 'Memuat AI Pose Detector...'
                    : armPhase === 'up'
                      ? 'Tangan di Atas Bahu — Turunkan!'
                      : armPhase === 'down'
                        ? 'Tangan di Bawah — Angkat di Atas Bahu!'
                        : 'Angkat tangan ke atas bahu lalu turunkan'}
                </Text>
              </View>
            </View>

            {/* WebView tersembunyi untuk pemrosesan MoveNet */}
            <WebView
              ref={webViewRef as never}
              source={{ html: POSE_DETECTOR_HTML }}
              onMessage={handleWebViewMessage}
              javaScriptEnabled
              originWhitelist={['*']}
              style={styles.hiddenWebView}
            />
          </>
        )}
      </View>

      {showEmulatorFallback ? (
        <TouchableOpacity
          style={styles.fallbackBtn}
          onPress={handleManualStep}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Simulasi gerak tangan naik turun"
        >
          <Text style={styles.fallbackBtnText}>
            Simulasi Angkat/Turun Tangan (Mode Emulator)
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 10,
  },
  missionTag: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.accentText,
  },
  counterText: {
    fontSize: 34,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  progressTrack: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
  },
  cameraCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    position: 'relative',
  },
  cameraPreview: {
    flex: 1,
  },
  overlayTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  badgeOk: {
    backgroundColor: 'rgba(11, 12, 16, 0.85)',
    borderColor: COLORS.successBorder,
  },
  badgeWarn: {
    backgroundColor: 'rgba(11, 12, 16, 0.85)',
    borderColor: COLORS.warningBorder,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  overlayBottom: {
    position: 'absolute',
    bottom: 14,
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  phasePill: {
    backgroundColor: 'rgba(11, 12, 16, 0.88)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  phasePillActive: {
    borderColor: COLORS.accentBorder,
  },
  phaseText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  hiddenWebView: {
    width: 1,
    height: 1,
    opacity: 0,
    position: 'absolute',
    top: -100,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  helperTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  helperText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  actionBtn: {
    marginTop: 6,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingHorizontal: 20,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    color: COLORS.textOnAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  fallbackBtn: {
    marginTop: 12,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackBtnText: {
    color: COLORS.textOnAccent,
    fontSize: 13,
    fontWeight: '800',
  },
});
