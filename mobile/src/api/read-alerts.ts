import { collection, doc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from '@react-native-firebase/firestore';

import { firestore } from '@/api/firebase';

const readAlertsOf = (userId: string) => collection(firestore, 'users', userId, 'readAlerts');

export function subscribeToReadAlerts(
  userId: string,
  onChange: (ids: ReadonlySet<string>) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    readAlertsOf(userId),
    (snapshot) => onChange(new Set(snapshot.docs.map((d) => d.id))),
    onError
  );
}

export async function markAlertRead(userId: string, alertId: string): Promise<void> {
  await setDoc(doc(readAlertsOf(userId), alertId), { readAt: serverTimestamp() });
}
