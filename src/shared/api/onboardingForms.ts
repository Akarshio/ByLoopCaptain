import {Alert, Linking} from 'react-native';
import {CAPTAIN_ONBOARDING_GOOGLE_FORM_URL, RESTAURANT_ONBOARDING_GOOGLE_FORM_URL} from './onboardingForms.generated';

export type OnboardingFormRole = 'CAPTAIN' | 'RESTAURANT';

function isApprovedGoogleFormsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (
      url.hostname === 'forms.gle' ||
      (url.hostname === 'docs.google.com' && url.pathname.startsWith('/forms/'))
    );
  } catch {
    return false;
  }
}

export async function openOnboardingVerificationForm(role: OnboardingFormRole): Promise<void> {
  const url = role === 'CAPTAIN' ? CAPTAIN_ONBOARDING_GOOGLE_FORM_URL : RESTAURANT_ONBOARDING_GOOGLE_FORM_URL;
  if (!url) {
    Alert.alert(
      'Verification form not configured',
      'The ByLoop team has not configured this Google Form link yet. Please contact the administrator.',
    );
    return;
  }
  if (!isApprovedGoogleFormsUrl(url)) {
    Alert.alert('Invalid form configuration', 'The configured verification link is not a valid Google Forms HTTPS URL. Please contact the administrator.');
    return;
  }
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Unable to open form', 'Please check your internet connection or contact the ByLoop administrator.');
  }
}
