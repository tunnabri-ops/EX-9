'use strict';

// Direct account / subscription pages for widely used services.
// Providers move these pages from time to time, so each entry also carries
// the in-account path in words. Links are starting points on the provider's
// own domain, never third-party "cancel for you" services.
//
// difficulty: 1 = one or two clicks, 2 = a few screens, 3 = retention maze
// or support contact often required.

const SERVICES = [
  // Streaming
  { id: 'netflix', name: 'Netflix', category: 'streaming', url: 'https://www.netflix.com/account', path: 'Account -> Cancel Membership', difficulty: 1, downgrade: 'Switch to the ad-supported or Standard plan instead of cancelling outright.', trap: 'Cancelling only stops the next renewal; access continues until the period ends, so there is no reason to wait.' },
  { id: 'spotify', name: 'Spotify', category: 'streaming', url: 'https://www.spotify.com/account/subscription/', path: 'Account -> Your plan -> Cancel Premium', difficulty: 1, downgrade: 'Premium Duo/Family splits the cost; the free tier keeps your playlists.', trap: 'If you subscribed through Apple or Google, cancelling here does nothing — cancel in that store instead.' },
  { id: 'youtube-premium', name: 'YouTube Premium', category: 'streaming', url: 'https://www.youtube.com/paid_memberships', path: 'Paid memberships -> Deactivate', difficulty: 2, downgrade: 'Premium Lite (where offered) keeps ad-free video without Music.', trap: 'Family-plan managers cancel for everyone; members only leave the group.' },
  { id: 'disney-plus', name: 'Disney+', category: 'streaming', url: 'https://www.disneyplus.com/account', path: 'Account -> Subscription -> Cancel', difficulty: 2, downgrade: 'The ad-supported tier is usually half the price of Premium.', trap: 'Bundle subscriptions (Hulu/ESPN) must be cancelled from the bundle account, not here.' },
  { id: 'amazon-prime', name: 'Amazon Prime', category: 'streaming', url: 'https://www.amazon.com/gp/primecentral', path: 'Prime Central -> Manage membership -> End membership', difficulty: 3, downgrade: 'Prime Video-only or monthly billing can be cheaper than full annual Prime.', trap: 'Expect several "keep your benefits" screens; the final End button is the only one that counts.' },
  { id: 'apple-tv', name: 'Apple TV+', category: 'streaming', url: 'https://apps.apple.com/account/subscriptions', path: 'Apple ID -> Subscriptions -> Apple TV+', difficulty: 1, downgrade: 'Apple One bundles TV+, Music and iCloud for less than the parts.', trap: 'All Apple-billed subscriptions live in this one list — check it for forgotten trials.' },
  { id: 'hbo-max', name: 'Max (HBO)', category: 'streaming', url: 'https://www.max.com/account', path: 'Account -> Subscription -> Cancel Subscription', difficulty: 2, downgrade: 'The with-ads plan keeps the same catalogue.', trap: 'If billed via Roku/Apple/Google, the cancel button here is disabled by design.' },
  { id: 'twitch', name: 'Twitch', category: 'streaming', url: 'https://www.twitch.tv/subscriptions', path: 'Subscriptions -> channel -> Do not renew', difficulty: 2, downgrade: 'Prime Gaming gives one free sub a month.', trap: 'Each channel subscription renews separately; cancelling one leaves the rest.' },

  // Software & cloud
  { id: 'adobe-cc', name: 'Adobe Creative Cloud', category: 'software', url: 'https://account.adobe.com/plans', path: 'Plans -> Manage plan -> Cancel your plan', difficulty: 3, downgrade: 'Single-app or Photography plans cost far less than All Apps.', trap: 'Annual plans billed monthly carry an early-termination fee of half the remaining term — check the date first.' },
  { id: 'microsoft-365', name: 'Microsoft 365', category: 'software', url: 'https://account.microsoft.com/services', path: 'Services & subscriptions -> Manage -> Cancel', difficulty: 2, downgrade: 'Microsoft 365 Basic keeps 100 GB storage without the desktop apps.', trap: 'Turning off recurring billing is not the same as cancelling a prepaid term.' },
  { id: 'dropbox', name: 'Dropbox', category: 'cloud', url: 'https://www.dropbox.com/account/plan', path: 'Settings -> Plan -> Cancel plan', difficulty: 2, downgrade: 'Plus (2 TB) covers most people; Standard is per-seat team pricing.', trap: 'Files over the free quota become read-only after downgrade; download first.' },
  { id: 'google-one', name: 'Google One', category: 'cloud', url: 'https://one.google.com/settings', path: 'Settings -> Cancel membership', difficulty: 1, downgrade: '100 GB is enough for most photo libraries; check actual usage first.', trap: 'If storage exceeds the free 15 GB after cancelling, Gmail stops receiving mail.' },
  { id: 'icloud', name: 'iCloud+', category: 'cloud', url: 'https://apps.apple.com/account/subscriptions', path: 'Apple ID -> Subscriptions -> iCloud+', difficulty: 1, downgrade: 'Drop a storage tier instead of cancelling if photos are the only driver.', trap: 'Downgrading below your used space pauses backups and photo sync.' },
  { id: 'notion', name: 'Notion', category: 'software', url: 'https://www.notion.so/my-account/billing', path: 'Settings -> Billing -> Change plan -> Free', difficulty: 2, downgrade: 'The free plan covers personal use; Plus mainly adds unlimited blocks for guests.', trap: 'Workspace owners cancel for the whole workspace — export pages first.' },
  { id: 'github', name: 'GitHub Pro/Team', category: 'software', url: 'https://github.com/settings/billing', path: 'Settings -> Billing -> Downgrade to Free', difficulty: 1, downgrade: 'Free covers unlimited public and private repos for individuals.', trap: 'Private-repo features like required reviewers stop working on downgrade.' },
  { id: 'canva', name: 'Canva Pro', category: 'software', url: 'https://www.canva.com/settings/billing-and-plans', path: 'Settings -> Billing & plans -> Cancel', difficulty: 2, downgrade: 'The free tier keeps designs editable; Pro mainly adds brand kit and background remover.', trap: 'Team seats bill per person — remove unused seats before cancelling entirely.' },
  { id: 'grammarly', name: 'Grammarly Premium', category: 'software', url: 'https://account.grammarly.com/subscription', path: 'Subscription -> Cancel subscription', difficulty: 2, downgrade: 'The free tier still catches spelling and basic grammar.', trap: 'A discount offer usually appears before the final confirmation — decide in advance.' },
  { id: '1password', name: '1Password', category: 'software', url: 'https://my.1password.com/billing', path: 'Billing -> Cancel subscription', difficulty: 2, downgrade: 'Individual is cheaper than Families if only you use it.', trap: 'Export your vault before cancelling; frozen accounts are read-only.' },

  // AI tools
  { id: 'chatgpt', name: 'ChatGPT Plus/Pro', category: 'ai', url: 'https://chatgpt.com/#settings/Subscription', path: 'Settings -> Subscription -> Cancel', difficulty: 2, downgrade: 'Plus covers most use; Pro is rarely worth 10x for individuals.', trap: 'Subscribed in the iOS/Android app? Then Apple/Google owns the billing, not OpenAI.' },
  { id: 'claude', name: 'Claude Pro/Max', category: 'ai', url: 'https://claude.ai/settings/billing', path: 'Settings -> Billing -> Cancel plan', difficulty: 2, downgrade: 'Pro is enough unless you hit limits daily; Max tiers scale fast.', trap: 'Cancelling keeps access until the period ends; usage limits do not change meanwhile.' },
  { id: 'midjourney', name: 'Midjourney', category: 'ai', url: 'https://www.midjourney.com/account', path: 'Account -> Manage subscription -> Cancel', difficulty: 2, downgrade: 'Basic with relaxed-mode hours suits occasional use.', trap: 'Unused fast hours do not roll over or refund on cancel.' },
  { id: 'perplexity', name: 'Perplexity Pro', category: 'ai', url: 'https://www.perplexity.ai/settings/account', path: 'Settings -> Account -> Manage subscription', difficulty: 2, downgrade: 'The free tier keeps cited answers; Pro adds model choice and uploads.', trap: 'Annual plans do not prorate — cancel right after renewal wastes the year.' },

  // Fitness, learning, news
  { id: 'strava', name: 'Strava', category: 'fitness', url: 'https://www.strava.com/settings/subscription', path: 'Settings -> My subscription -> Cancel', difficulty: 2, downgrade: 'The free tier still records activities and segments basics.', trap: 'App-store subscriptions must be cancelled in the store, not on the web.' },
  { id: 'duolingo', name: 'Duolingo Super', category: 'learning', url: 'https://www.duolingo.com/settings/subscription', path: 'Settings -> Super Duolingo -> Cancel', difficulty: 2, downgrade: 'Family plan splits across up to six learners.', trap: 'Free trials convert automatically; set a reminder two days before.' },
  { id: 'coursera', name: 'Coursera Plus', category: 'learning', url: 'https://www.coursera.org/account-settings', path: 'Account settings -> Subscriptions -> Cancel', difficulty: 2, downgrade: 'Single-course payment beats Plus if you take one course a year.', trap: 'Cancelling Plus does not cancel individual course subscriptions.' },
  { id: 'nyt', name: 'The New York Times', category: 'news', url: 'https://myaccount.nytimes.com/', path: 'Account -> Subscription -> Cancel', difficulty: 3, downgrade: 'Basic news-only beats the All Access bundle if you skip Games/Cooking.', trap: 'Historically required chat/phone in some regions; keep the confirmation number.' },
  { id: 'medium', name: 'Medium', category: 'news', url: 'https://medium.com/me/settings/security', path: 'Settings -> Membership -> Cancel membership', difficulty: 2, downgrade: 'Friend of Medium is a donation tier, not extra reading access.', trap: 'Annual memberships keep running to term; no partial refunds.' },
  { id: 'audible', name: 'Audible', category: 'streaming', url: 'https://www.audible.com/account/overview', path: 'Account details -> Cancel membership', difficulty: 3, downgrade: 'Pause for up to 3 months instead if you only need a break.', trap: 'Unused credits vanish on cancel — spend them first, owned books stay.' },
  { id: 'kindle-unlimited', name: 'Kindle Unlimited', category: 'streaming', url: 'https://www.amazon.com/kindle-dbs/ku/ku-central', path: 'Kindle Unlimited Central -> Cancel Kindle Unlimited', difficulty: 2, downgrade: 'Library cards (Libby) cover most reading for free.', trap: 'Borrowed titles are removed from devices when membership ends.' },

  // Utilities & other
  { id: 'nordvpn', name: 'NordVPN', category: 'utility', url: 'https://my.nordaccount.com/billing/subscriptions/', path: 'Billing -> Subscriptions -> Cancel auto-renewal', difficulty: 2, downgrade: 'Basic plan drops the password manager and cloud extras.', trap: 'Intro pricing renews at a much higher rate — note the renewal price, not the first.' },
  { id: 'expressvpn', name: 'ExpressVPN', category: 'utility', url: 'https://www.expressvpn.com/subscriptions', path: 'My subscription -> Turn off automatic renewal', difficulty: 2, downgrade: 'Annual billing is the only sensible tier; monthly is punitive.', trap: 'Turning off auto-renewal keeps the paid term; that is the correct move.' },
  { id: 'patreon', name: 'Patreon', category: 'creator', url: 'https://www.patreon.com/settings/memberships', path: 'Settings -> Memberships -> Cancel per creator', difficulty: 2, downgrade: 'Drop to a lower tier instead of leaving a creator entirely.', trap: 'Each creator is a separate membership with its own renewal date.' },
  { id: 'substack', name: 'Substack (paid newsletters)', category: 'news', url: 'https://substack.com/settings', path: 'Settings -> Subscriptions -> per publication', difficulty: 2, downgrade: 'Free tiers keep most posts; paid often adds comments/archive.', trap: 'Every publication bills separately — audit the full list, not one.' },
  { id: 'google-play', name: 'Google Play subscriptions', category: 'store', url: 'https://play.google.com/store/account/subscriptions', path: 'Play Store -> Payments & subscriptions -> Subscriptions', difficulty: 1, downgrade: 'This one list shows every Android-billed subscription at once.', trap: 'Deleting the app never cancels the subscription.' },
  { id: 'apple-subscriptions', name: 'Apple subscriptions (all)', category: 'store', url: 'https://apps.apple.com/account/subscriptions', path: 'Apple ID -> Subscriptions', difficulty: 1, downgrade: 'Review the whole list yearly; trials hide here.', trap: 'Family sharing: the organiser pays, members cannot cancel for them.' },
  { id: 'paypal-recurring', name: 'PayPal automatic payments', category: 'store', url: 'https://www.paypal.com/myaccount/autopay/', path: 'Settings -> Payments -> Automatic payments', difficulty: 2, downgrade: 'Cancelling here stops payment but may leave the service account owing.', trap: 'Always cancel at the service first, then remove the PayPal authorisation.' },
  { id: 'zoom', name: 'Zoom Pro', category: 'software', url: 'https://zoom.us/billing', path: 'Billing -> Current plans -> Cancel subscription', difficulty: 2, downgrade: 'Free covers 40-minute group calls; Basic suits most people.', trap: 'Add-ons (webinar, phone) bill separately from the base plan.' },
  { id: 'slack', name: 'Slack Pro', category: 'software', url: 'https://app.slack.com/admin/billing', path: 'Workspace settings -> Billing -> Change plan', difficulty: 2, downgrade: 'Free keeps 90 days of history — export before downgrading.', trap: 'Per-seat billing: deactivated members may still count until removed.' },
  { id: 'figma', name: 'Figma Professional', category: 'software', url: 'https://www.figma.com/settings/billing', path: 'Settings -> Billing -> Downgrade', difficulty: 2, downgrade: 'Free covers 3 files per project; viewers are always free.', trap: 'Editor seats auto-add when someone edits — audit seats monthly.' },
  { id: 'x-premium', name: 'X Premium', category: 'social', url: 'https://x.com/settings/subscription', path: 'Settings -> Premium -> Manage subscription', difficulty: 2, downgrade: 'Basic keeps the checkmark-adjacent features without the price of Premium+.', trap: 'Subscribed via app stores costs more and must be cancelled there.' },
];

const CATEGORIES = [...new Set(SERVICES.map((s) => s.category))].sort();

function getService(id) {
  return SERVICES.find((s) => s.id === String(id).toLowerCase()) || null;
}

function searchServices(query, category) {
  const q = String(query || '').trim().toLowerCase();
  return SERVICES.filter((s) => {
    if (category && s.category !== category) return false;
    if (!q) return true;
    return [s.id, s.name, s.category, s.path, s.downgrade, s.trap]
      .join(' ').toLowerCase().includes(q);
  });
}

module.exports = { SERVICES, CATEGORIES, getService, searchServices };
