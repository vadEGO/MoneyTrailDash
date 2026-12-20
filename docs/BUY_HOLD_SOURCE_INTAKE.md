# Buy-and-hold source intake

Use the signed-in MoneyTrail home. The three source textboxes are client-side
and ephemeral. Values are neither submitted to Hermes nor stored on the server.
Do not paste source text, allocation figures, private URLs or notes into them.

## Input contract

Each source gets a separate list split on spaces, newlines, commas or
semicolons. A token is an explicit venue or instrument namespace followed by
a colon and the listed identifier, for example `NASDAQ:MU`. Case is folded
to uppercase, and an identical token joins lists; bare tickers are ignored.
Validate the actual instrument and vehicle before entering a token. Matching
identifiers are overlap for research, not proof of active holdings.

## Mapping Hermes snapshots

The private combined-watchlist CSV currently exposes:
`book_id,label,ticker_or_exposure,book,weight_pct_as_shown,evidence_status,cross_source_note`.

1. Use stable `book_id` plus verified header/as-of to identify the book. Route
   only the matching InvestAnswers AI portfolio to IA13, and only the intended
   Real Vision model book to its list. For Jordi use a separately identified
   model book or explicitly dated public disclosure. Never merge personal
   disclosure and model-book rows without labeling that distinction upstream.
2. Use `evidence_status` and the dated source itself to decide whether a row is
   a position, disclosed exposure or a research lead. Skip unconfirmed or
   ambiguous rows when building a holdings-derived research list.
3. A `ticker_or_exposure` value is only a starting point. Verify the venue,
   share class, instrument and vehicle in the source or an independent market
   reference. The CSV has no separate authoritative venue field; do not
   mechanically prefix symbols. Keep BTC exposure without a confirmed
   vehicle, chart tags, issuer-only names and unverified listings out of this
   mapping until resolved. Never alias different share classes.
4. After verification copy only the resulting `VENUE:INSTRUMENT` identifiers.
   Keep weights, notes, confirmation metadata and member content in Hermes
   private storage. Nothing is committed, bundled or placed in a public table.

Automation should wait for an independently verified private data contract
with source identity, as-of, evidence type, venue and exact instrument fields.
A distinct Patreon portfolio update is not evidence of IA13 membership.

## Private backup and restore

Download the source lists to a private JSON file, or choose a backup, review its
source counts, and explicitly replace the lists in this tab. There is no upload
or account storage. Validation checks format, not venue or instrument identity.
Unresolved entries, weights, and evidence remain in the private source ledger.
