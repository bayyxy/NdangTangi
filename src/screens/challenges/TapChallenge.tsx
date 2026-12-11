import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  AccessibilityInfo,
} from 'react-native';
import { generateTapTargets, getDifficultyConfig } from '../../utils/helpers';
import { COLORS, RADIUS } from '../../constants/theme';

const { width: W, height: H } = Dimensions.get('window');
const TARGET_SIZE = 68;

interface Props {
  difficulty: 'easy' | 'medium' | 'hard';
  onComplete: () => void;
}

export default function TapChallenge({ difficulty, onComplete }: Props) {
  const config = getDifficultyConfig(difficulty);
  const [targets, setTargets] = useState(() => generateTapTargets(config.tapCount));
  const [currentIndex, setCurrentIndex] = useState(0);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const wrongFlash = useRef(new Animated.Value(0)).current;

  const startPulse = useCallback(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced) return;
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.12, duration: 450, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 450, useNativeDriver: true }),
        ])
      ).start();
    });
  }, [pulseAnim]);

  useEffect(() => {
    startPulse();
  }, [currentIndex, startPulse]);

  const handleTapTarget = () => {
    pulseAnim.stopAnimation();
    const next = currentIndex + 1;
    if (next >= targets.length) {
      onComplete();
    } else {
      setCurrentIndex(next);
    }
  };

  const handleWrongTap = () => {
    Animated.sequence([
      Animated.timing(wrongFlash, { toValue: 1, duration: 120, useNativeDriver: true }),
      Animated.timing(wrongFlash, { toValue: 0, duration: 120, useNativeDriver: true }),
    ]).start();
    setTargets(generateTapTargets(config.tapCount));
    setCurrentIndex(0);
  };

  const current = targets[currentIndex];
  const progress = currentIndex / targets.length;

  return (
    <View style={styles.container}>
      <Animated.View
        pointerEvents="none"
        style={[styles.wrongFlashOverlay, { opacity: wrongFlash }]}
      />
      {/* Header Tantangan */}
      <View style={styles.header}>
        <Text style={styles.missionTag}>Misi: Ketuk Target Acak</Text>
        <Text style={styles.counterText}>
          {currentIndex} / {targets.length} Target
        </Text>
        <Text style={styles.subtitle}>
          Ketuk lingkaran oranye di area bawah sesuai urutan nomor
        </Text>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      {/* Area Tap Layar */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={handleWrongTap}
        style={styles.tapArea}
        accessibilityLabel="Area tantangan ketuk target"
      >
        <Animated.View
          style={[
            styles.target,
            {
              left: (current.x / 100) * (W - TARGET_SIZE - 32),
              top: (current.y / 100) * (H * 0.45),
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              handleTapTarget();
            }}
            style={styles.targetInner}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`Target nomor ${currentIndex + 1}`}
          >
            <Text style={styles.targetNumber}>{currentIndex + 1}</Text>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>

      <View style={styles.footerBar}>
        <Text style={styles.hint}>
          Ketuk lingkaran bernomor tepat sasaran. Jika meleset, hitungan diulang dari awal.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  wrongFlashOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#3D0D14',
  },
  header: {
    alignItems: 'center',
    marginBottom: 12,
  },
  missionTag: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.accentText,
  },
  counterText: {
    fontSize: 28,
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
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
  },
  tapArea: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
    overflow: 'hidden',
  },
  target: {
    position: 'absolute',
    width: TARGET_SIZE,
    height: TARGET_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetInner: {
    width: TARGET_SIZE,
    height: TARGET_SIZE,
    borderRadius: TARGET_SIZE / 2,
    backgroundColor: COLORS.accent,
    borderWidth: 3,
    borderColor: COLORS.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  targetNumber: {
    color: COLORS.textOnAccent,
    fontSize: 24,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  footerBar: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  hint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
});
