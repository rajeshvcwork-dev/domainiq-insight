INSERT INTO public.knowledge_articles
(slug, section, title, meta_title, meta_description, executive_summary, introduction, why_it_matters, body_md, best_practices, common_mistakes, faq, related_metrics, keywords, is_published, is_featured, is_cornerstone, reading_minutes, published_at)
VALUES
($$domain-history-and-archives$$,$$guides$$,$$Domain History and Archives: How to Check What a Domain Was Used For$$,$$Domain History Check — Archive Records and Past Use | DomainIQ$$,$$How to check domain history using archive snapshots, registration records and link data — and how to spot a spam past before you buy.$$,
$$Domain history is the record of how a name has been used over time. Archived snapshots, registration changes and link patterns together reveal whether a domain was a legitimate business, a parked page or a spam network node.$$,
$$Domains carry their past with them. A name that spent three years hosting auto-generated content looks fine in a WHOIS record and terrible in an archive crawl. History checking is where most bad purchases get caught.$$,
$$A damaging history can permanently limit what a domain can be used for. Advertising platforms, email providers and search engines all retain long memories of abusive behaviour tied to a hostname.$$,
$$## What to examine

**Archive snapshots.** Sample several years, not just the most recent capture. Look for language changes, sudden template swaps and content that does not match the name.

**Registration continuity.** Compare the creation date with the first archived capture. A long gap usually indicates the domain dropped and was re-registered.

**Link patterns.** Rapid link growth from unrelated directories or foreign-language sites is a classic spam signature.

**Reputation lists.** Check whether the hostname appears in public blocklists for malware, phishing or spam.

## Reading the timeline

Build a simple chronology: first capture, main content periods, gaps, and the current state. A domain with one consistent theme across ten years is a very different asset from one with four unrelated identities.

## When gaps are acceptable

Not every gap is fatal. Small businesses lapse and recover domains all the time. What matters is whether the theme changed and whether the change coincides with low-quality content.$$,
$$- Sample archive snapshots from at least three separate years.
- Compare the archived language against your target market.
- Cross-check the registration timeline against the archive timeline.
- Look for abrupt content-theme changes rather than absolute link counts.
- Save screenshots of what you found before bidding.$$,
$$- Checking only the latest archived capture.
- Assuming no archive record means no history.
- Ignoring a foreign-language spam period on an English-language name.
- Treating parking pages as evidence of past authority.
- Buying at auction before the history check is complete.$$,
$$[{"q":"How far back does domain history go?","a":"Archive coverage varies by domain, but well-linked sites are often captured from the late 1990s onward."},{"q":"Does a bad history ever recover?","a":"Sometimes, with a clean rebuild, disavowed toxic links and sustained legitimate content — but it is slow and uncertain."},{"q":"Is a parked-page history a problem?","a":"Not usually. It signals unused potential rather than abuse, though it also means little accumulated authority."}]$$::jsonb,
ARRAY['history','expired','backlinks'],ARRAY['domain history','check domain history','domain archive lookup','past use of a domain','domain wayback check'],true,true,false,7,now()),

($$domain-security-signals$$,$$guides$$,$$Domain Security Signals: HTTPS, DNSSEC, Email Authentication and Reputation$$,$$Domain Security Signals — HTTPS, SPF, DMARC, Reputation | DomainIQ$$,$$The security signals that matter in domain due diligence: TLS certificates, HSTS, DNSSEC, SPF, DKIM, DMARC and blocklist reputation.$$,
$$Domain security signals show how carefully a name is administered and whether it has been abused. TLS configuration, DNSSEC, email authentication records and blocklist status are the four checks worth running on every domain.$$,
$$Security posture is one of the few due-diligence areas where the evidence is unambiguous: a record either exists and validates, or it does not. That makes it an excellent objective input to a buying decision.$$,
$$A domain with a poor reputation costs money before you earn any. Emails land in spam, browsers warn visitors, and ad platforms reject campaigns — all traceable to signals you could have checked in advance.$$,
$$## Transport security

A valid TLS certificate with a modern protocol version is table stakes. HSTS instructs browsers to use HTTPS only, closing downgrade attacks. Expired or mismatched certificates indicate neglect.

## DNS integrity

DNSSEC signs DNS answers so they cannot be forged in transit. Its presence suggests deliberate administration; its absence is common and not a red flag on its own.

## Email authentication

- **SPF** lists the servers allowed to send mail for the domain.
- **DKIM** cryptographically signs outbound messages.
- **DMARC** tells receivers what to do when SPF or DKIM fails, and where to send reports.

A domain with no SPF or DMARC can be spoofed easily, and one previously used for spam may already be filtered by major providers.

## Reputation

Public blocklists and safe-browsing databases record hostnames associated with malware, phishing and spam. A listing is a serious finding that should be resolved before any commercial use.

## Reading the whole picture

No single signal decides a purchase. A well-configured domain with a clean reputation is simply cheaper to operate than one you must rehabilitate.$$,
$$- Verify certificate validity, expiry and hostname match.
- Publish SPF, DKIM and DMARC before sending any mail from a new domain.
- Enable HSTS once HTTPS is stable across all subdomains.
- Check blocklists before purchase, not after launch.
- Re-test security signals after every DNS or hosting change.$$,
$$- Launching email on a newly acquired domain without authentication records.
- Assuming HTTPS alone means the domain is secure.
- Ignoring a blocklist entry as "historic".
- Leaving a wildcard SPF record that permits any sender.
- Enabling HSTS before all subdomains support HTTPS.$$,
$$[{"q":"Do security signals affect domain value?","a":"Indirectly. A clean reputation and working configuration reduce the cost and risk of putting the domain to use."},{"q":"Is missing DNSSEC a deal breaker?","a":"No. It is common. It matters most for domains handling logins, payments or sensitive email."},{"q":"How do I fix a blocklisted domain?","a":"Remove the abusive content or compromise, then request delisting through each list's process. Recovery takes time."}]$$::jsonb,
ARRAY['security','dnssec','technical','risk'],ARRAY['domain security check','spf dkim dmarc','domain reputation','https hsts','domain blocklist check'],true,false,false,7,now()),

($$domain-technical-health$$,$$guides$$,$$Domain Technical Health: DNS, Hosting, Redirects and Performance$$,$$Domain Technical Health Check — DNS, Hosting, Redirects | DomainIQ$$,$$How to assess a domain's technical health: DNS records, name servers, response codes, redirect chains, mail configuration and hosting performance.$$,
$$Technical health describes how a domain currently resolves and responds. Working DNS, a clean redirect path, consistent status codes and correct mail records tell you whether a name is live, parked, broken or abandoned.$$,
$$Two domains can look identical in a marketplace listing while one resolves in 80 milliseconds and the other returns a certificate error behind three redirects. Technical checks separate the working asset from the neglected one.$$,
$$Technical problems are usually cheap to fix but expensive to discover late — particularly redirect chains and mail misconfiguration that silently lose traffic and messages after a migration.$$,
$$## Core checks

**Name servers and A/AAAA records.** Do they resolve, and to a real host?

**Status codes.** A live site returns 200. Parked pages, holding servers and 5xx errors all mean something different.

**Redirect chains.** Each hop costs time and leaks link equity. One permanent redirect to the canonical hostname is ideal.

**www and apex consistency.** Both should resolve, with one canonical target.

**MX records.** Their presence indicates the domain is or was used for email; their absence means mail will bounce.

**Response performance.** Slow first-byte times point at weak hosting rather than a weak domain, but they affect any site you build there.

## What "parked" really means

A parked domain resolves to a placeholder, typically at the registrar. It confirms the name is registered and controlled but tells you nothing about its commercial value.

## After you acquire

Re-point DNS deliberately, set a single canonical hostname, install a valid certificate, and re-check the redirect path from every variant before announcing the domain publicly.$$,
$$- Test both apex and www variants over HTTP and HTTPS.
- Collapse redirect chains to a single permanent hop.
- Confirm MX records match your intended mail provider.
- Monitor DNS propagation after any change.
- Re-check status codes a day after migration, not just immediately.$$,
$$- Leaving both www and apex serving identical content without canonicalisation.
- Chaining redirects through an old domain that later expires.
- Assuming a 200 response means the site is healthy.
- Forgetting MX records when moving hosting.
- Judging a domain's worth by its current hosting quality.$$,
$$[{"q":"Does slow hosting reduce a domain's value?","a":"No. Hosting is replaceable; the value sits in the name, its history and its links."},{"q":"What does a parked domain tell me?","a":"That it is registered and controlled, and usually not in active commercial use."},{"q":"How many redirects are acceptable?","a":"One. Every additional hop adds latency and dilutes signals."}]$$::jsonb,
ARRAY['technical','security'],ARRAY['domain technical check','dns records check','redirect chain','domain health check','mx records'],true,false,false,6,now()),

($$domain-liquidity-explained$$,$$academy$$,$$Domain Liquidity Explained: How Fast Can You Actually Sell?$$,$$Domain Liquidity Explained — How Fast a Domain Sells | DomainIQ$$,$$Liquidity measures how quickly a domain converts to cash. Learn what drives it, how it differs from value, and how to build a liquid domain portfolio.$$,
$$Liquidity is how quickly a domain can be sold near its estimated value. High-liquidity names have many potential buyers; low-liquidity names may be worth a great deal to exactly one buyer who may never appear.$$,
$$Domain investors routinely conflate value and liquidity. A five-figure appraisal means nothing if the only realistic buyer is a company that already owns a suitable name.$$,
$$Liquidity determines your portfolio's cash-flow profile. Illiquid names tie up capital and renewal budget for years; liquid names fund the rest of the portfolio.$$,
$$## What drives liquidity

- **Buyer breadth** — how many businesses would plausibly want this exact name.
- **Category demand** — active, well-funded sectors transact more often.
- **Extension** — `.com` is by far the most liquid; most alternatives are materially slower.
- **Length and clarity** — short, clean, pronounceable names move faster.
- **Price realism** — an ambitious ask converts a liquid name into an illiquid one.

## The liquidity spectrum

At the top sit short `.com` dictionary words and common two-word commercial phrases: many buyers, predictable pricing. In the middle sit good brandables and niche keyword names. At the bottom sit hyphenated, numeric, long-tail and obscure-extension names, where a sale may take years.

## Liquidity versus value

A domain can be high-value and low-liquidity (a strategic match for one corporation) or moderate-value and high-liquidity (a clean two-word `.com` in a busy sector). Portfolios need both, weighted toward liquidity if renewals must be self-funding.

## Improving liquidity

Price at the market rather than the dream, list on the major venues, respond to enquiries within hours, and remove friction from the transfer process.$$,
$$- Weight liquidity alongside value when acquiring.
- Keep enough liquid names to cover annual renewal costs.
- List at a realistic buy-now price rather than "make offer" for mid-tier names.
- Track how long comparable names take to sell, not just their prices.
- Reprice stale listings annually.$$,
$$- Holding a portfolio entirely of low-liquidity speculative names.
- Refusing fair offers while renewal costs compound.
- Assuming a high appraisal implies a fast sale.
- Listing on a single marketplace.
- Ignoring transfer friction that stalls buyers at the final step.$$,
$$[{"q":"What is a liquid domain?","a":"One with many plausible buyers that can be sold near its estimated value within a short period."},{"q":"Are non-.com extensions illiquid?","a":"Generally far less liquid than .com, though a few extensions have active niche markets."},{"q":"How is liquidity scored?","a":"By buyer breadth, extension, string quality, category demand and observed sale frequency for comparable names."}]$$::jsonb,
ARRAY['liquidity','valuation','comparable-sales'],ARRAY['domain liquidity','how fast do domains sell','domain portfolio strategy','sell a domain name'],true,false,false,6,now()),

($$comparable-domain-sales$$,$$academy$$,$$Comparable Domain Sales: How to Use Comps to Price a Domain$$,$$Comparable Domain Sales — Using Comps to Price a Domain | DomainIQ$$,$$How to find and use comparable domain sales: which comps count, how to adjust for extension and length, and why asking prices are not evidence.$$,
$$Comparable sales are recorded transactions for similar domains. Used properly they turn a subjective appraisal into an evidence-based range; used carelessly they justify almost any number you want.$$,
$$Comps are the closest thing the domain market has to public price discovery. The discipline lies in choosing genuinely similar names and adjusting honestly for the differences.$$,
$$A negotiation backed by three real, recent, closely matched sales is far stronger than one backed by an automated estimate. Comps move discussions from opinion to evidence.$$,
$$## What makes a good comparable

- **Same extension** — `.com` sales rarely price a `.net` correctly.
- **Similar length and structure** — one word versus two changes the market entirely.
- **Same category** — finance and crafts do not trade at the same multiples.
- **Recent** — the market moves; sales older than two or three years need discounting.
- **Actually sold** — completed transactions only.

## Adjusting comps

Start with the comp price, then adjust for differences: subtract for extra length, hyphens or numerals; adjust for category demand; discount older sales; and consider whether the comp was an end-user sale or a wholesale trade between investors. End-user sales are typically several times higher.

## Building a range

Take three to five adjusted comps. The lowest adjusted figure approximates a wholesale exit, the median a typical negotiated outcome, and the highest an end-user price. That spread is your valuation range.

## Why asking prices mislead

The vast majority of listings never sell. A portfolio of names asking five figures each proves only what owners hope for, not what buyers pay.$$,
$$- Use only completed sales, never asking prices.
- Restrict comps to the same extension wherever possible.
- Weight recent sales more heavily than older ones.
- Distinguish wholesale from end-user transactions.
- Record the comps you used so you can revisit the reasoning later.$$,
$$- Cherry-picking the single highest comp available.
- Comparing across extensions without adjustment.
- Using a decade-old sale as current evidence.
- Ignoring category differences between otherwise similar strings.
- Treating one outlier sale as a market benchmark.$$,
$$[{"q":"Where can I find domain sales data?","a":"Public marketplace and auction sale reports are the primary sources; several sites aggregate them into searchable histories."},{"q":"How many comps do I need?","a":"Three to five closely matched sales are enough to build a credible range."},{"q":"Why is my domain worth less than a similar sale?","a":"Usually extension, length, category demand or buyer type differ. Adjust the comp rather than adopting its price."}]$$::jsonb,
ARRAY['comparable-sales','valuation','liquidity'],ARRAY['comparable domain sales','domain sales data','domain comps','domain price research'],true,false,false,6,now()),

($$how-to-negotiate-a-domain-purchase$$,$$academy$$,$$How to Negotiate a Domain Purchase: A Practical Playbook$$,$$How to Negotiate a Domain Purchase — Buyer Playbook | DomainIQ$$,$$A step-by-step domain negotiation playbook: research, first contact, anchoring, counter-offers, escrow and closing without overpaying.$$,
$$Domain negotiation rewards preparation over persuasion. Set a walk-away number, open below your target, justify with evidence, and always close through escrow.$$,
$$Most domain purchases are one-to-one negotiations with no published price and no deadline. Whoever is better prepared — and less emotionally attached — captures the value.$$,
$$The difference between a well-run and a poorly run negotiation on the same domain is routinely 30–50% of the price. It is the highest-return hour in the whole acquisition process.$$,
$$## Before you make contact

Complete your valuation, gather comparable sales, verify the domain's history and confirm the seller actually controls it. Decide your maximum price and write it down. Identify your fallback options — the alternative names you would accept.

## First contact

Keep it short, polite and neutral. Do not reveal urgency, funding or business plans; a seller who learns a funded company needs this exact name will reprice immediately. Ask for their price rather than opening with yours where possible.

## Anchoring and counters

If you must open, anchor meaningfully below target but not insultingly low. Justify with evidence: comparable sales, extension differences, length. Move in decreasing increments, which signals you are approaching a limit.

## Common seller tactics

Expect claims of other interested buyers, appraisal certificates and "expiring" discounts. Treat all three as unverified. Your walk-away number is the answer to each.

## Closing safely

Use a reputable escrow service for anything beyond trivial value. Confirm transfer method, authorisation code and timing in writing, and only release funds once the domain is in your account and unlocked.$$,
$$- Fix your maximum price before the first message.
- Negotiate by email so the record is preserved.
- Justify every offer with evidence rather than opinion.
- Use decreasing increments to signal your ceiling.
- Close through escrow, always.$$,
$$- Revealing your budget, timeline or business plan.
- Contacting from a corporate email that reveals a funded buyer.
- Bidding against yourself with a second improved offer.
- Skipping escrow to save a small fee.
- Exceeding your walk-away number because of auction pressure.$$,
$$[{"q":"Should I make the first offer?","a":"Ask for the seller's price where you can. If you must open, anchor below your target with evidence."},{"q":"Is escrow necessary for small purchases?","a":"For very low values marketplace protection may suffice, but escrow is strongly advised for anything meaningful."},{"q":"What if the seller will not move?","a":"Walk away and revisit in a few months. Domain sellers frequently soften once a name sits unsold."}]$$::jsonb,
ARRAY['negotiation','valuation','comparable-sales'],ARRAY['domain negotiation','how to buy a domain from someone','domain purchase escrow','negotiate domain price'],true,true,false,7,now()),

($$domain-backlinks-explained$$,$$guides$$,$$Domain Backlinks Explained: Quality, Toxicity and Inherited Link Equity$$,$$Domain Backlinks Explained — Link Quality and Toxic Links | DomainIQ$$,$$What backlinks are, how referring domains differ from link counts, how to spot toxic links, and how much link equity really survives a domain purchase.$$,
$$Backlinks are links from other sites to a domain. Quality, relevance and the number of distinct referring domains matter far more than raw link totals — and toxic links transfer to the new owner along with the good ones.$$,
$$Link profiles are the most misrepresented number in expired-domain sales. Tens of thousands of links from a handful of spam sources is a liability presented as an asset.$$,
$$Inherited links are the main reason people pay a premium for aged domains. Understanding which links carry value — and which carry risk — is what makes that premium rational.$$,
$$## Referring domains versus total links

One site linking a thousand times is roughly one endorsement. A thousand distinct sites linking once each is a very different signal. Always evaluate referring domains first.

## What makes a link valuable

- **Relevance** — a link from a topically related site
- **Editorial placement** — inside real content, not a footer or sidebar list
- **Source authority** — the linking site has genuine standing
- **Anchor text** — natural and varied, not repetitive commercial phrases
- **Traffic** — the link actually sends visitors

## Toxic link signatures

Directory blasts, comment and forum spam, private blog networks, unrelated foreign-language sites, and sudden link spikes with identical anchors all suggest manipulation. These follow the domain into your ownership.

## How much equity survives a purchase

Less than sellers claim. Links pointing to specific URLs lose value if those pages disappear, and relevance decays when the new site covers a different topic. Assume a substantial haircut and treat surviving equity as a bonus.

## Disavow with care

Disavowing is a blunt instrument. Use it for clearly manipulative patterns, not for every low-quality link.$$,
$$- Judge profiles by referring domains and relevance, not totals.
- Sample the actual linking pages before valuing a profile.
- Check anchor-text distribution for unnatural repetition.
- Preserve the original URL structure to retain deep-link equity.
- Rebuild on the same topic wherever possible.$$,
$$- Buying on link count alone.
- Assuming all links survive a rebuild.
- Repurposing a domain into an unrelated niche and expecting authority to carry over.
- Disavowing indiscriminately after purchase.
- Ignoring foreign-language spam links because the counts look impressive.$$,
$$[{"q":"Do backlinks transfer when I buy a domain?","a":"The links remain in place, but their value depends on whether the linked pages still exist and whether your content stays relevant."},{"q":"How many backlinks does a domain need?","a":"There is no target number. A handful of relevant editorial links outperforms thousands of low-quality ones."},{"q":"Can toxic links be removed?","a":"You can request removal or disavow them, but recovery is slow and not guaranteed."}]$$::jsonb,
ARRAY['backlinks','seo','history'],ARRAY['backlink checker','domain backlinks','toxic backlinks','referring domains','link equity'],true,true,false,7,now()),

($$is-this-domain-available$$,$$dictionary$$,$$Is This Domain Available? Registered, Expiring, Premium and Dropping$$,$$Is This Domain Available? Availability States Explained | DomainIQ$$,$$What domain availability really means: available, registered, premium, expiring, redemption, pending delete — and what you can do in each state.$$,
$$"Available" is only one of several states a domain can be in. Registered, premium, expiring, redemption and pending-delete each allow a different action, from instant registration to backordering or making an offer.$$,
$$A simple available/taken answer hides the most useful information in domain research: how a taken name might become obtainable, and when.$$,
$$Knowing the exact state tells you whether to register now, place a backorder, prepare for an auction, approach the owner, or move on entirely.$$,
$$## The states

**Available.** Unregistered and free to register at standard price.

**Premium.** Unregistered but priced above standard by the registry, common in newer extensions. Note the renewal price, which is often premium too.

**Registered and in use.** Someone owns it and is using it. Acquisition means negotiation.

**Registered and parked.** Owned but idle. Often a speculative holding — negotiation is realistic.

**Expiring.** Past its renewal date and heading toward auction or deletion. Backorder services compete for these.

**Redemption.** Expired; only the original owner can recover it, at a premium fee.

**Pending delete.** Around five days before public release. Nobody can register it during this window.

**Dropped.** Released to the pool; typically caught within seconds by drop-catch services if it has any value.

## What to do in each case

Register immediately if available and it fits. Backorder if expiring. Wait and monitor if in redemption. Approach the owner if parked. Prepare a valuation and ceiling before any auction.$$,
$$- Confirm the state at the registry, not from a cached lookup.
- Check premium renewal pricing before registering a premium name.
- Place backorders with more than one drop-catch provider for valuable names.
- Set a valuation ceiling before an expiry auction begins.
- Re-check status immediately before acting; states change daily.$$,
$$- Assuming an expired domain is immediately registrable.
- Registering a premium name without checking renewal cost.
- Missing the auction window for an expiring domain you wanted.
- Believing a parked domain is unobtainable.
- Trusting a stale availability result from a third-party tool.$$,
$$[{"q":"How soon can I register an expired domain?","a":"Usually about 75 days after expiry, once grace, redemption and pending-delete periods have elapsed."},{"q":"What is a premium domain?","a":"An unregistered name that the registry prices above standard, frequently with a higher recurring renewal fee."},{"q":"Can I buy a domain that is registered?","a":"Yes, by approaching the owner or using a broker. Many parked domains are held specifically for resale."}]$$::jsonb,
ARRAY['availability','registration','expired'],ARRAY['is this domain available','domain availability check','premium domain','domain backorder','pending delete domain'],true,false,false,5,now()),

($$decision-confidence-explained$$,$$dictionary$$,$$Decision Confidence Explained: How to Read the Confidence Level in a Report$$,$$Decision Confidence Explained — Reading Report Confidence | DomainIQ$$,$$What the confidence level in a domain report means, why it varies between domains, and how to act when confidence is low.$$,
$$Confidence measures how much independent evidence supports a report's conclusion. It reflects data coverage, not optimism: a positive verdict with low confidence simply means fewer signals were available to confirm it.$$,
$$Any analysis presented without a confidence level invites false certainty. Public domain data is uneven — some names have twenty years of records, others almost none.$$,
$$Confidence tells you how much additional checking a decision deserves. On a small hand registration, low confidence is tolerable. On a five-figure acquisition, it is a stop signal.$$,
$$## What raises confidence

- Complete registration data from the registry
- Multiple archived snapshots across several years
- Resolving DNS with consistent, verifiable records
- A valid TLS certificate and reachable site
- Comparable sales in the same extension and category

## What lowers confidence

- Redacted or unavailable registration data
- No archive history
- Non-resolving DNS or an unreachable host
- Extensions with limited public data
- A string with no meaningful comparables

## How to act on each level

**High.** Multiple independent sources agree. Proceed on the verdict, with normal checks for value.

**Medium.** The picture is clear but incomplete. Verify the two or three signals most relevant to your use.

**Low.** Evidence is sparse. Do manual research before committing meaningful money — registry lookup, archive review and a trademark search at minimum.

## Confidence is not quality

A low-confidence report on an excellent domain is common, particularly for freshly dropped names. It describes what could be observed, not what the domain is worth.$$,
$$- Read the confidence level before the verdict.
- Scale your manual verification to the purchase size.
- Re-run reports on fast-moving domains before bidding.
- Prefer decisions supported by several independent signals.
- Keep the report as documentation of what was known at the time.$$,
$$- Treating low confidence as a negative verdict.
- Committing significant capital on sparse evidence.
- Comparing verdicts across domains while ignoring their confidence levels.
- Assuming confidence improves simply by re-running the same scan.
- Expecting certainty from data that is redacted by design.$$,
$$[{"q":"Why is confidence low on a good domain?","a":"Usually because public data is sparse — redacted registration details, no archive history or a thin comparable-sales record."},{"q":"Does re-running the report raise confidence?","a":"Only if the underlying data changed. Confidence tracks evidence availability, not repetition."},{"q":"Should I skip low-confidence domains?","a":"No. Verify manually instead, in proportion to how much you plan to spend."}]$$::jsonb,
ARRAY['confidence','recommendation'],ARRAY['domain report confidence','domain analysis accuracy','domain due diligence confidence'],true,false,false,5,now())
ON CONFLICT (slug) DO UPDATE SET
  section = EXCLUDED.section, title = EXCLUDED.title, meta_title = EXCLUDED.meta_title,
  meta_description = EXCLUDED.meta_description, executive_summary = EXCLUDED.executive_summary,
  introduction = EXCLUDED.introduction, why_it_matters = EXCLUDED.why_it_matters,
  body_md = EXCLUDED.body_md, best_practices = EXCLUDED.best_practices,
  common_mistakes = EXCLUDED.common_mistakes, faq = EXCLUDED.faq,
  related_metrics = EXCLUDED.related_metrics, keywords = EXCLUDED.keywords,
  is_published = EXCLUDED.is_published, is_featured = EXCLUDED.is_featured,
  is_cornerstone = EXCLUDED.is_cornerstone, reading_minutes = EXCLUDED.reading_minutes;