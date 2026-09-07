export const DISCLAIMER_COPY =
  'This app helps you log cycles and estimate upcoming periods and fertile days from your own history. It is not a medical device and is not birth control. Estimates can be wrong. Talk to a clinician about fertility and health concerns.';

export function DisclaimerBanner() {
  return <p className="disclaimer-banner">{DISCLAIMER_COPY}</p>;
}
