import { collection, onSnapshot, type Unsubscribe } from '@react-native-firebase/firestore';

import { firestore } from '@/api/firebase';
import { toActiveNwsAlerts, type NwsAlert, type NwsAlertDoc } from '@/lib/nws-alerts';

export function subscribeToNwsAlerts(
  onChange: (alerts: NwsAlert[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(firestore, 'nws_alerts'),
    (snapshot) => {
      onChange(toActiveNwsAlerts(snapshot.docs.map((doc) => ({ id: doc.id, data: doc.data() as NwsAlertDoc }))));
    },
    onError
  );
}
