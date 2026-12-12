import React from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { useNotes } from '../../context/NotesContext';
import { useTheme } from '../../context/ThemeContext';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';

export const ProfileScreen: React.FC = () => {
  const { colors, isDark, toggleTheme } = useTheme();
  const { user, logout, firebaseReady } = useAuth();
  const { notes, stats } = useNotes();

  const initials = (user?.displayName || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out of AI Study Buddy?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: colors.text }]}>Profile</Text>

        <Card style={styles.profileCard}>
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.avatarText, { color: colors.primary }]}>{initials}</Text>
          </View>
          <Text style={[styles.name, { color: colors.text }]}>{user?.displayName || 'Student'}</Text>
          <Text style={[styles.email, { color: colors.textSecondary }]}>{user?.email}</Text>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNum, { color: colors.text }]}>{notes.length}</Text>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Notes</Text>
            </View>
            <View style={[styles.vDivider, { backgroundColor: colors.border }]} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNum, { color: colors.accent }]}>{stats.streakDays}d</Text>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Study Streak</Text>
            </View>
          </View>
        </Card>

        <Card style={styles.settingsCard}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Preferences</Text>

          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name={isDark ? 'moon' : 'sunny'} size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.settingTitle, { color: colors.text }]}>Dark Mode</Text>
                <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                  {isDark ? 'Dark theme enabled' : 'Light theme enabled'}
                </Text>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconBox, { backgroundColor: colors.secondarySoft }]}>
                <Ionicons name="cloud-done-outline" size={18} color={colors.secondary} />
              </View>
              <View>
                <Text style={[styles.settingTitle, { color: colors.text }]}>Storage & Sync</Text>
                <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                  {firebaseReady
                    ? 'Cloud Firestore + Offline AsyncStorage'
                    : 'Offline AsyncStorage (Add Firebase keys in .env)'}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        <Button
          title="Log Out"
          variant="danger"
          onPress={handleLogout}
          icon={<Ionicons name="log-out-outline" size={19} color="#FFFFFF" />}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 32 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4, marginBottom: 16 },
  profileCard: { alignItems: 'center', paddingVertical: 24, marginBottom: 16 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 26, fontWeight: '800' },
  name: { fontSize: 20, fontWeight: '700' },
  email: { fontSize: 13.5, marginTop: 3 },
  divider: { width: '100%', height: 1, marginVertical: 18 },
  summaryRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-around' },
  summaryItem: { alignItems: 'center' },
  summaryNum: { fontSize: 22, fontWeight: '800' },
  summaryLabel: { fontSize: 12.5, marginTop: 2 },
  vDivider: { width: 1, height: 36 },
  settingsCard: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 14 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: { fontSize: 15, fontWeight: '600' },
  settingSub: { fontSize: 12, marginTop: 2, maxWidth: 230 },
  rowDivider: { height: 1, marginVertical: 14 },
});
