import { Redirect } from 'expo-router';
import { useSession } from '@/lib/session';

/** A bare voltrus:// link (a plain launch from a development or store build) lands here. */
export default function Index() {
  return <Redirect href={useSession() ? '/approvals' : '/sign-in'} />;
}
