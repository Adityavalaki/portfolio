# THREAT
| Actor | Entry point | Worst realistic abuse | Mitigation in place | Gap? |
|---|---|---|---|---|
| Anonymous visitor | contact form | spam to the inbox | honeypot field, Web3Forms limits | the public key can be reused by a bot |
| Logged-in user | none | n/a | no accounts | no |
| Insider | GitHub / Vercel account | defaced site | account security | TODO: confirm 2FA on both |
| Third-party API | Web3Forms | reads or loses messages | none | accepted |
| Compromised dependency | assets/vendor | script runs on the page | pinned and self-hosted | no Content-Security-Policy yet |
