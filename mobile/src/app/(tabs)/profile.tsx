import { signOut } from '@react-native-firebase/auth';
import { deleteField, doc, onSnapshot, updateDoc } from '@react-native-firebase/firestore';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { auth, firestore } from '@/api/firebase';
import { EditingField, ProfileField } from '@/components/profile/profile-field';
import { TabButton } from '@/components/profile/profile-tab-button';
import {
  Dialog,
  DialogActions,
  DialogCancel,
  DialogClose,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FontFamily, ProfileColors, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { UserProfileSchema, type UserProfile } from '@/lib/users';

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
        const parsed = UserProfileSchema.safeParse(snapshot.data());
        setProfile(parsed.success ? parsed.data : null);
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
              <Button label="Delete account" variant="tertiary" onPress={() => setDialog('deleteAccount')} />
              <Button label="Sign out" variant="secondary" onPress={() => setDialog('signOut')} />
            </View>
          </>
        ) : (
          // TODO: list the user's reports.
          <Text style={styles.emptyText}>No reports yet.</Text>
        )}
      </ScrollView>

      <Dialog open={dialog === 'signOut'} onOpenChange={(open) => !open && setDialog(null)}>

        <DialogClose />
        <DialogTitle
          icon={
            <SymbolView
              name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
              size={18}
              tintColor={ProfileColors.primary}
            />
          }>
          Signout
        </DialogTitle>
        <DialogDescription>Are you sure you want to sign out?</DialogDescription>
        <DialogActions>
          <DialogCancel>
            <Button label="Cancel" variant="tertiary" />
          </DialogCancel>
          <Button label="Sign out" onPress={handleSignOut} />
        </DialogActions>
      </Dialog>
      <Dialog open={dialog === 'deleteAccount'} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogClose />
        <DialogTitle
          icon={
            <SymbolView name={{ ios: 'trash', android: 'delete', web: 'delete' }} size={18} tintColor={ProfileColors.destructive} />
          }>
          Delete your account?
        </DialogTitle>
        <DialogDescription>
          Your account and all associated data will be permanently deleted. This action cannot be undone.
        </DialogDescription>
        <DialogActions>
          <DialogCancel>
            <Button label="Cancel" variant="tertiary" labelColor={ProfileColors.text} />
          </DialogCancel>
          <Button label="Delete account" variant="destructive" onPress={handleDeleteAccount} />
        </DialogActions>
      </Dialog>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: ProfileColors.background },
  content: {
    paddingHorizontal: Spacing.eleven,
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
  emptyText: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.label, marginTop: Spacing.three },
});
