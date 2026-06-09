import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { db, auth } from '../config/firebase';
import { UserProfile } from '../types';

export async function createUserProfile(profile: UserProfile): Promise<void> {
  await setDoc(doc(db, 'users', profile.uid), profile, { merge: true });
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function updateDisplayName(uid: string, name: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { displayName: name });
  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: name });
  }
}
