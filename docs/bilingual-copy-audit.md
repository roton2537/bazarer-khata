# Bazarer Khata — Bengali & English UI Copy Audit

Audit baseline: `f7225de395a4fdd2fb168849ca379924e0ae76e7` (the current head of PR #42 at audit time).
Prepared on: 2026-12-01.
Scope: app shell and navigation; Home; Purchase list and entry/edit; Report and Report Insights; Settlement; Members and Settings; Feed; Group Chat; Entry/auth/onboarding; phone access and device recovery; shared header/language controls; English dictionary in `src/lib/language.js`.

## Executive summary

This is a copy/localization audit, not an accounting or database change. The app already has a large Bengali-to-English dictionary (about 540 keys), but there are still 21 distinct literal `t(...)` strings used by the reviewed screens without a matching English entry. The missing items are concentrated in Report Insights, Settlement and mobile navigation. A few labels are inconsistent between tabs, card headings and English terminology.

Recommended approach:
1. Adopt the glossary below as the single source of truth.
2. Add the 22 missing English translations and verify the English UI route-by-route.
3. Apply the Bengali wording changes consistently to visible headings and controls.
4. Check overflow/wrapping at 320px, 360px, 390px and tablet widths; avoid long English labels in the bottom nav and action rows.
5. Keep this as a copy-only change set: do not alter calculations, RPCs, permissions, month closing, carry-forward, or stored data.

## Proposed canonical glossary

| UI area | Bengali (recommended) | English (recommended) | Notes |
|---|---|---|---|
| Primary navigation | হোম | Home | Keep short |
| Primary navigation | বাজার | Purchases | Existing English is suitable; the page title can be “বাজারের তালিকা / Purchase list” |
| Primary navigation | রিপোর্ট | Reports | Use plural for the report area |
| Primary navigation | হিসাব | Settlements | More accurate than generic “Balances” because this area includes who-pays-whom and payment records |
| More menu | আরও | More | Mobile-only menu label |
| Members page | সদস্য ও আমন্ত্রণ | Members & Invites | Heading reflects member list, invite and device approval tools |
| Settings page | সেটিংস | Settings | Keep |
| Activity page | নোটিফিকেশন | Notifications | Prefer over “খবর / Activity” where it means push/in-app alerts |
| Home metric | মাসের মোট বাজার | Total purchases this month | Avoid “Total spent” if the report total includes all group purchases |
| Home metric | আপনার বাজারের ভাগ | Your share | Distinguish share liability from the amount the user personally bought |
| Home metric | আপনার কেনাকাটা | Your purchases | Avoid mixing “বাজার করেছেন” with “আপনার বাজার” |
| Home metric | আপনার দেনা-পাওনা | Your balance | Use only where signed balance direction is also clear |
| Home section | মাসের বাজেট | Monthly budget | Keep the same wording in Settings and Home |
| Home section | সাম্প্রতিক কেনাকাটা | Recent purchases | Use “কেনাকাটা” consistently for purchase records |
| Purchase list | বাজারের তালিকা | Purchase list | Keep |
| Purchase action | নতুন বাজার যোগ করুন | Add purchase | Prefer action-led button copy |
| Purchase form | পণ্যের নাম | Product name | Keep |
| Purchase form | পরিমাণ | Quantity | Add only if quantity field exists; do not imply a field that is absent |
| Purchase form | একক দাম | Unit price | Use only if unit price is actually collected |
| Purchase form | মোট দাম | Total amount | Clearer than generic “মোট” in line-item context |
| Purchase form | মান ও মন্তব্য | Quality & note | Recommended label for the requested quality/note field; field is not yet implemented |
| Report heading | মাসের সারাংশ | Monthly summary | Keep one term across Bengali/English |
| Report section | সদস্যের বাজার ও ভাগ | Member purchases & shares | Preserve this section expanded by default |
| Report section | পণ্যভিত্তিক হিসাব | Product breakdown | More natural than “Product report” |
| Report section | দিনভিত্তিক খরচ | Daily spending | Short, mobile-friendly |
| Report section | মাসিক খরচের প্রবণতা | Monthly spending trend | Use “trend”, not “comparison”, for chart context |
| Report section | সংশোধন ও পরিবর্তনের ইতিহাস | Corrections & change history | Avoid mixing “audit” jargon into member-facing UI |
| Report export | CSV ডাউনলোড | Download CSV | Do not call CSV an Excel file; optionally add helper text “Excel-এ খোলা যাবে” |
| Settlement page | দেনা-পাওনার হিসাব | Settlements | Clear page title |
| Carry-forward card | আগের মাসের বকেয়া | Previous month balance | Existing Bengali heading is good; English should avoid “Carry Forward” jargon |
| Personal card | আপনার দেনা-পাওনা | Your balance | Better than vague “আপনার হিসাব / My settlement” |
| Task section | আপনার করণীয় | Action needed | Short and clear |
| Settlement list | কে কাকে কত দেবেন | Who pays whom | Natural and compact; alternative “কার কাছ থেকে কে কত পাবেন” is longer and less suitable as a heading |
| Payment history | পরিশোধের ইতিহাস | Payment history | Use “payment” only where it means a recorded transfer |
| Admin action | মাসের হিসাব চূড়ান্ত করুন | Finalize month | Avoid “Finalize” in Bengali copy |
| Admin action | বকেয়া পরের মাসে নিন | Carry balance forward | Use this explanatory action only; keep the accounting meaning precise |
| Member status | বিরতিতে | On pause | More understandable than “paused” alone |
| Group actions | গ্রুপ ছাড়ুন / গ্রুপ মুছুন | Leave group / Delete group | Keep separate; never use a generic “Remove” for both |

## Confirmed untranslated strings in English mode

The following 21 distinct user-facing strings are passed through `t(...)` in the reviewed screen files but have no corresponding entry in the English dictionary. In English mode, they therefore remain Bengali unless translated elsewhere at runtime.

| File | Bengali source string | Recommended English |
|---|---|---|
| App.jsx | আরও | More |
| App.jsx | মেনু বন্ধ করুন | Close menu |
| App.jsx | আরও মেনু | More menu |
| Home.jsx | টি অপেক্ষমাণ পরিশোধ — হিসাব ট্যাবে দেখুন | pending payment(s) — view in Settlements |
| Report.jsx | টি অপেক্ষায় | pending |
| ReportInsights.jsx | দৈনিক বাজার | Daily purchases |
| ReportInsights.jsx | প্রেরক | Sender |
| ReportInsights.jsx | পরিমাণ | Amount |
| ReportInsights.jsx | অবস্থা | Status |
| ReportInsights.jsx | সংশোধনের ইতিহাস | Correction history |
| ReportInsights.jsx | অনুরোধকারী | Requested by |
| ReportInsights.jsx | কারণ | Reason |
| ReportInsights.jsx | আরও হিসাব দেখুন | View more details |
| ReportInsights.jsx | সংশোধন ও অডিট হিস্ট্রি | Corrections & audit history |
| ReportInsights.jsx | বিস্তারিত পেমেন্ট হিস্ট্রি ও নিশ্চিতকরণ হিসাব ট্যাবে দেখুন। | View payment history and confirmations in Settlements. |
| ReportInsights.jsx | হিসাব খুলুন | Open Settlements |
| ReportInsights.jsx | CSV ডাউনলোড | Download CSV |
| Settlement.jsx | আগের মাসের বকেয়া | Previous month balance |
| Settlement.jsx | আপনার হিসাব | Your balance |
| Members.jsx | নির্বাচিত মাসের মোট বাজারের সীমা নির্ধারণ করুন। ৮০% হলে সতর্কতা দেখাবে। | Set a spending limit for the selected month. A warning appears at 80%. |
| Members.jsx | নির্বাচিত মাসের বাজেট | Budget for selected month |
| parts.jsx | — | The `en` value is a language-code sentinel, not visible UI copy; it should remain unchanged. |

Note: the string-count check covers literal `t('...')` and `t("...")` calls in the reviewed screen files. Dynamic interpolated text, strings outside `t()`, browser-native validation messages, and backend-generated error text need a separate manual pass.

## Additional copy consistency issues to resolve

1. **“খবর” vs “নোটিফিকেশন”** — the bell opens the Feed/notification centre, while Settings describes push notifications. Standardize the user-facing page name as “নোটিফিকেশন / Notifications”; use “ফিড / Activity feed” only if it is intentionally a chronological activity stream rather than alerts.
2. **“বাজার” vs “কেনাকাটা” vs “Purchase”** — use “বাজার” for the shared group ledger concept and “কেনাকাটা / purchases” for individual records. Do not randomly alternate these within the same page.
3. **“হিসাব”, “দেনা-পাওনা”, “ব্যালেন্স”, “পরিশোধ”** — keep distinct meanings: balance = net amount owed/receivable; settlement = who should pay whom; payment = a recorded payment awaiting/after confirmation.
4. **“চূড়ান্ত”, “খসড়া”, “চলমান হিসাব”** — use one status pair consistently: “চলমান / In progress” and “চূড়ান্ত / Finalized”. Avoid “খসড়া / Draft” for a month that is actively accumulating purchases, as Draft may imply an unpublished document.
5. **English terminology** — remove untranslated technical terms such as Carry Forward, Opening Balance, Force Finalize, Audit History, and Payment filter from member-facing copy when a clear English equivalent exists. Keep technical names only in developer/admin diagnostics.
6. **Action labels** — prefer verbs: “পরিশোধ যোগ করুন / Record payment”, “তারিখ বন্ধ করুন / Close date”, “মাস চূড়ান্ত করুন / Finalize month”. Avoid generic labels like “লিখে রাখুন / Save” where a more specific action is clearer.
7. **Capitalization** — use sentence case in English headings and buttons; reserve title case for product/brand names.
8. **Punctuation and numerals** — keep Bengali full stops and Bengali numerals in Bengali mode; use standard English punctuation and Western numerals in English mode. Check interpolated count labels so pluralization is grammatically correct.
9. **Accessibility text** — translate aria-labels, title attributes, menu labels and empty-state messages too, not only visible headings.
10. **Brand naming** — the app shell contains both “MessMate” and “বাজারের খাতা”. Choose one public-facing product name and use it consistently in welcome, sign-in, setup and browser metadata. Suggested: “Bazarer Khata” with Bengali display name “বাজারের খাতা”.

## Screen-by-screen recommended title inventory

- **Home:** হোম / Home; মাসের মোট বাজার / Total purchases this month; আপনার বাজারের ভাগ / Your share; আপনার কেনাকাটা / Your purchases; আপনার দেনা-পাওনা / Your balance; মাসের বাজেট / Monthly budget; সাম্প্রতিক কেনাকাটা / Recent purchases.
- **Purchases:** বাজারের তালিকা / Purchase list; নতুন বাজার যোগ করুন / Add purchase; বাজারের তথ্য পরিবর্তন / Edit purchase; পণ্যের নাম / Product name; মান ও মন্তব্য / Quality & note (only after field implementation); কারা ভাগে আছেন / Shared among.
- **Reports:** মাসিক রিপোর্ট / Monthly report; সদস্যের বাজার ও ভাগ / Member purchases & shares; পণ্যভিত্তিক হিসাব / Product breakdown; দিনভিত্তিক খরচ / Daily spending; মাসিক খরচের প্রবণতা / Monthly spending trend; সংশোধন ও পরিবর্তনের ইতিহাস / Corrections & change history.
- **Settlements:** দেনা-পাওনার হিসাব / Settlements; আগের মাসের বকেয়া / Previous month balance; আপনার দেনা-পাওনা / Your balance; আপনার করণীয় / Action needed; কে কাকে কত দেবেন / Who pays whom; পরিশোধের ইতিহাস / Payment history; হিসাব সমন্বয় / Balance adjustment; মাসের হিসাব চূড়ান্ত করুন / Finalize month.
- **Members:** সদস্য ও আমন্ত্রণ / Members & invites; সদস্যের নাম / Member name; যোগ দিয়েছেন / Joined; সক্রিয় / Active; বিরতিতে / On pause; সাবেক সদস্য / Former member; অ্যাডমিন / Admin.
- **Settings:** সেটিংস / Settings; ভাষা / Language; মাসের বাজেট / Monthly budget; খাওয়ার বিরতি / Meal pause; নোটিফিকেশন / Notifications; খাতা ও অ্যাকাউন্ট / Ledger & account; বিপজ্জনক কাজ / Danger zone.
- **Feed:** নোটিফিকেশন / Notifications; নতুন / New; সব / All; কোনো নতুন নোটিফিকেশন নেই / No new notifications.
- **Group chat:** গ্রুপ চ্যাট / Group chat; বার্তা লিখুন / Write a message; পাঠান / Send; বার্তা পাঠানো যায়নি / Message could not be sent.
- **Authentication & access:** স্বাগতম / Welcome; লগইন / Sign in; নতুন খাতা তৈরি করুন / Create a ledger; আমন্ত্রণ গ্রহণ করুন / Accept invitation; খাতা খুলুন / Open ledger; পাসওয়ার্ড পুনরুদ্ধার / Reset password; ডিভাইস পুনরুদ্ধার / Recover device.

## Responsive copy QA checklist

- 320px, 360px, 390px, 430px mobile widths; tablet and desktop.
- Bottom navigation remains short: Home, Purchases, Reports, Settlements, More.
- Long labels wrap naturally; no clipped headings, overlapping badges or horizontal scrolling.
- English labels are tested separately because they are often longer than Bengali labels.
- Button labels remain readable without shrinking text excessively.
- Dialog titles and destructive confirmation copy remain understandable on small screens.
- Screen-reader labels and keyboard menu labels are translated.
- Bengali and English versions show the same information and actions; only wording changes.
- Confirm the “Member purchases & shares” report section remains expanded by default.
- Verify the language switch persists across reload, sign-out/sign-in and group switching.

## Out of scope / separate product work

- The requested product quality/note field is not present in Purchase Entry yet. This audit recommends the label “মান ও মন্তব্য / Quality & note”, but implementation needs the intended scope (per product line or per purchase) and a separate data/RPC migration.
- Do not change financial terms in a way that could imply a different accounting rule. In particular, “আগের মাসের বকেয়া” means opening carried balance, not previous-month purchases added again.
- No code, database schema, data, RPC, accounting rule, or production deployment was changed as part of creating this audit document.
