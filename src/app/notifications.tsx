import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { triggerInstantNotification } from '../services/notificationService';
import { COLORS, RADIUS } from '../constants/theme';

export default function NotificationsScreen() {
  const handleInstant = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        ' ',
        'Notifikasi .'
      );
      return;
    }

  };

  return (
    <View style={styles.screen}>
      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={handleInstant}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel=" "
      >
        <Text style={styles.primaryBtnText}> </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    padding: 20,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  primaryBtnText: {
    color: COLORS.textOnAccent,
    fontSize: 14,
    fontWeight: '800',
  },
});
