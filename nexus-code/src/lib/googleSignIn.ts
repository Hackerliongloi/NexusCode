import { getProviders, signIn } from 'next-auth/react';

export async function signInWithGoogle(callbackUrl: string) {
  const providers = await getProviders();
  if (!providers) throw new Error('Could not reach sign-in. Please try again.');
  if (!providers.google) throw new Error('Google sign-in is not configured for this deployment. Contact the contest organiser.');

  await signIn('google', { callbackUrl }, { prompt: 'select_account' });
}
