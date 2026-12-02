// Single place for the site address, store links and official sources.
import featured from '../data/featured.json';

export const SITE_NAME = 'Pass Citizenship Test';

const configuredUrl = (process.env.SITE_URL ?? '').trim().replace(/\/+$/, '');

/** Placeholder until a domain is chosen. ".invalid" can never resolve. */
export const SITE_URL = configuredUrl || 'https://site-url-not-set.invalid';

/**
 * Search engines may index the site only when it has a real address, is the
 * production deployment, and its questions have been checked.
 */
export const INDEXABLE =
  configuredUrl !== '' &&
  process.env.VERCEL_ENV === 'production' &&
  featured.verifiedAgainstBooklet !== null;

export const APP_STORE_ID = '6798171743';
export const APP_STORE_URL = `https://apps.apple.com/au/app/pass-citizenship-test/id${APP_STORE_ID}`;
export const PLAY_ID = 'com.hashamahmad.pass_citizenship_test';
export const PLAY_URL_PLAIN = `https://play.google.com/store/apps/details?id=${PLAY_ID}`;
// The referrer lets Play Console count installs that came from this website.
export const PLAY_URL = `${PLAY_URL_PLAIN}&referrer=${encodeURIComponent('utm_source=website&utm_medium=referral')}`;

export const OFFICIAL_PRACTICE_URL = 'https://citizenshippracticetest.homeaffairs.gov.au/';
export const BOOKLET_URL =
  'https://immi.homeaffairs.gov.au/citizenship/test-and-interview/our-common-bond';
export const HOME_AFFAIRS_TEST_URL = 'https://immi.homeaffairs.gov.au/citizenship/test-and-interview';
export const SUPPORT_URL = 'https://github.com/hassham/PassAustralianCitizenshipTest/issues';
export const APP_PRIVACY_URL =
  'https://github.com/hassham/PassAustralianCitizenshipTest/blob/master/PRIVACY.md';
export const LICENCE_URL = 'https://creativecommons.org/licenses/by/4.0/';

export const absoluteUrl = (path: string) => new URL(path, `${SITE_URL}/`).href;

export const DISCLAIMER =
  'Unofficial study resource made by an independent developer. Not affiliated with or endorsed by the Australian Government, and no guarantee of passing.';
