import { signOut } from '@react-native-firebase/auth';
import { deleteField, doc, onSnapshot, updateDoc } from '@react-native-firebase/firestore';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { auth, firestore } from '@/api/firebase';
import { ConfirmModal } from '@/components/profile/confirm-modal';
import { EditingField } from '@/components/profile/editing-field';
import { ProfileField } from '@/components/profile/profile-field';
import { TabButton } from '@/components/profile/profile-tab-button';
import { FontFamily, ProfileColors, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

type UserProfile = {
  firstName: string;
  lastName?: string;
  username: string;
  email: string;
};

type ProfileTab = 'account' | 'history';
type EditableField = 'name' | 'email' | 'username';
type ConfirmDialog = 'signOut' | 'deleteAccount';

export default function ProfileScreen() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [tab, setTab] = useState<ProfileTab>('account');
  const [editing, setEditing] = useState<EditableField | null>(null);
  const [dialog, setDialog] = useState<ConfirmDialog | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }
    return onSnapshot(
      doc(firestore, 'users', user.uid),
      (snapshot) => {
        setProfile((snapshot.data() as UserProfile | undefined) ?? null);
      },
      () => setProfile(null)
    );
  }, [user]);

  const fullName = profile ? [profile.firstName, profile.lastName].filter(Boolean).join(' ') : '';

  async function handleSave(field: EditableField, value: string) {
    if (!user) {
      return;
    }
    const trimmed = value.trim();
    try {
      if (field === 'name') {
        const [firstName, ...rest] = trimmed.split(/\s+/);
        if (!firstName) {
          Alert.alert('Name is required.');
          return;
        }
        const lastName = rest.join(' ');
        await updateDoc(doc(firestore, 'users', user.uid), {
          firstName,
          lastName: lastName === '' ? deleteField() : lastName,
        });
      } else {
        // TODO: email changes need verifyBeforeUpdateEmail(), and username changes need the
        // `usernames` lookup doc moved, which firestore.rules doesn't allow from the client yet.
        Alert.alert('Not available yet', `Changing your ${field} isn't supported yet.`);
        return;
      }
      setEditing(null);
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : undefined);
    }
  }

  function handleSignOut() {
    setDialog(null);
    signOut(auth).catch((err) => {
      Alert.alert('Sign out failed', err instanceof Error ? err.message : undefined);
    });
  }

  function handleDeleteAccount() {
    setDialog(null);
    // TODO: delete the user's Firestore data and auth account (needs a backend function, since
    // firestore.rules blocks client deletes of `users` and `usernames` docs).
    Alert.alert('Not available yet', "Deleting your account isn't supported yet.");
  }

  const fields: { key: EditableField; label: string; value: string }[] = [
    { key: 'name', label: 'Name', value: fullName },
    { key: 'email', label: 'Email', value: profile?.email ?? '' },
    { key: 'username', label: 'Username', value: profile?.username ?? '' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.avatar} />
          <View style={styles.headerText}>
            <Text style={styles.name} numberOfLines={2}>
              {fullName}
            </Text>
            <Text style={styles.username}>{profile?.username}</Text>
          </View>
        </View>

        <View style={styles.tabs} accessibilityRole="tablist">
          <TabButton label="Account" active={tab === 'account'} onPress={() => setTab('account')} />
          <TabButton
            label="Report History"
            active={tab === 'history'}
            onPress={() => setTab('history')}
          />
        </View>

        {tab === 'account' ? (
          <>
            <View style={styles.fields}>
              {fields.map((field) =>
                editing === field.key ? (
                  <EditingField
                    key={field.key}
                    label={field.label}
                    initialValue={field.value}
                    onCancel={() => setEditing(null)}
                    onSave={(value) => handleSave(field.key, value)}
                  />
                ) : (
                  <ProfileField
                    key={field.key}
                    label={field.label}
                    value={field.value}
                    onEdit={() => setEditing(field.key)}
                  />
                ),
              )}
            </View>

            <View style={styles.actions}>
              <Pressable style={styles.deleteButton} onPress={() => setDialog('deleteAccount')}>
                <Text style={styles.deleteText}>Delete account</Text>
              </Pressable>
              <Pressable style={styles.signOutButton} onPress={() => setDialog('signOut')}>
                <Text style={styles.signOutText}>Sign out</Text>
              </Pressable>
            </View>
          </>
        ) : (
          // TODO: list the user's reports.
          <Text style={styles.emptyText}>No reports yet.</Text>
        )}
      </ScrollView>

      <ConfirmModal
        visible={dialog === 'signOut'}
        icon={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
        iconColor={ProfileColors.primary}
        title="Signout"
        message="Are you sure you want to sign out?"
        confirmLabel="Sign out"
        confirmColor={ProfileColors.primary}
        cancelColor={ProfileColors.primary}
        onCancel={() => setDialog(null)}
        onConfirm={handleSignOut}
      />
      <ConfirmModal
        visible={dialog === 'deleteAccount'}
        icon={{ ios: 'trash', android: 'delete', web: 'delete' }}
        iconColor={ProfileColors.destructive}
        title="Delete your account?"
        message="Your account and all associated data will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete account"
        confirmColor={ProfileColors.destructive}
        cancelColor={ProfileColors.text}
        onCancel={() => setDialog(null)}
        onConfirm={handleDeleteAccount}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: ProfileColors.background },
  content: {
    paddingHorizontal: 20,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.one,
    marginBottom: Spacing.thirteen,
  },
  avatar: {
    width: 91,
    height: 91,
    borderRadius: 45.5,
    backgroundColor: ProfileColors.avatar,
  },
  headerText: { flex: 1, gap: Spacing.two },
  name: { fontSize: 24, fontFamily: FontFamily.medium, color: ProfileColors.text },
  username: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.text },
  tabs: { flexDirection: 'row', marginBottom: Spacing.three },
  fields: { gap: Spacing.three },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.twelve,
  },
  deleteButton: { paddingHorizontal: Spacing.four, paddingVertical: Spacing.ten },
  deleteText: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.primary },
  signOutButton: {
    backgroundColor: ProfileColors.signOutBackground,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.ten,
  },
  signOutText: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.signOutText },
  emptyText: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.label, marginTop: Spacing.three },
});
