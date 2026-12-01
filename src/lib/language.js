import React, {createContext, useContext} from 'react';
export const LanguageContext = createContext({language:'bn',setLanguage:async()=>{}});
export const useLanguage = () => useContext(LanguageContext);
let current = 'bn';
export function setCurrentLanguage(language){current=language==='en'?'en':'bn';}
export function language(){return current;}
const english = {
'অ্যাডমিন হিসেবে এই সদস্যের বাজার সংশোধন করছেন।':'You are editing this member’s purchase as an admin.',
'অ্যাডমিন যেকোনো সদস্যের এই মাসের পণ্যের নাম পরিবর্তন করতে পারবেন।':'Admins can rename products purchased by any member this month.',
'চূড়ান্ত মাসে পণ্যের নাম পরিবর্তন বন্ধ থাকে।':'Product renaming is disabled for finalized months.',
'নতুন পণ্যের নাম':'New product name',
'নতুন পণ্যের নাম লিখুন।':'Enter the new product name.',
'পণ্যের নাম পরিবর্তন':'Rename product',
'পণ্যের নাম পরিবর্তন করবেন?':'Rename this product?',
'এই মাসে সব সদস্যের বাজারে একই নামের পণ্য পরিবর্তন হবে। দাম, তারিখ, ক্রেতা ও ভাগ অপরিবর্তিত থাকবে।':'This renames the matching product in every member’s purchases this month. Amounts, dates, buyers and shares stay unchanged.',
'নাম পরিবর্তন করুন':'Rename',
'পণ্যের নাম পরিবর্তন হয়েছে।':'Product name updated.',
'টি আইটেম আপডেট হয়েছে।':'items updated.',

'আপনি বাজার করেছেন':'Your purchases',
'আপনার দেনা–পাওনা':'Your payments', 'পুরো হিসাব দেখুন':'View full report', 'এই মাসে আপনার কোনো বাকি নেই।':'You have no outstanding payments this month.',
'যাঁকে দেবেন':'Pay to', 'যাঁর কাছ থেকে পাবেন':'Receive from', 'সদস্যদের হিসাব':'Member accounts',
'বাকি পরিশোধ':'Left to settle', 'পরিশোধের সংখ্যা':'Transfers', 'সদস্যের বাজার ও ভাগ':'Member spending and shares', 'পার্থক্য':'Difference', 'প্রাপক':'Recipient', 'যিনি দেবেন':'Payer',
'চ্যাট':'Chat',
"অনুমোদন পাওয়া যায়নি। কোডের মেয়াদ শেষ হলে আবার কোড নিন।":"No approval yet. If the code expired, request a code again.",
"পুরোনো সদস্যের খাতা ফেরত নিন":"Recover an existing ledger",
"নিজের নতুন ফোনে কোড নিন। গ্রুপের অ্যাডমিনকে সরাসরি কোড দেখিয়ে নিজের নামটি নিশ্চিত করুন।":"Get a code on your new phone. Show it to your group admin in person and confirm your member name.",
"কোড ১০ মিনিট কার্যকর। এই পাতা খোলা রাখুন।":"The code lasts 10 minutes. Keep this page open.",
"এটি আমার হিসাব — ফেরত নিন":"This is my account — restore access",
"অনুমোদন দেখুন":"Check approval",
"ফোনের কোড নিন":"Get device code",
"অনুমোদন হয়েছে। সদস্য নিজের ফোনে অনুমোদন দেখে পিন তৈরি করবেন।":"Approved. The member can now check approval and set a PIN on their phone.",
"পুরোনো সদস্যের ফোন অনুমোদন":"Approve an existing member’s phone",
"সদস্যকে সরাসরি চিনে তাঁর ফোনের কোড মিলিয়ে নিন। যে সদস্যের এখনও ইউজারনেম নেই, তালিকায় তাঁর আগের নাম বাছুন।":"Verify the member in person and match the code on their phone. Select their original name. Only members without a username are eligible.",
"সদস্য বাছুন":"Choose a member",
"সদস্যের ফোনের কোড":"Member’s device code",
"এই ফোন অনুমোদন করুন":"Approve this phone",
"পিন":"PIN",
"৮ থেকে ১২টি সংখ্যা দিন।":"Enter 8 to 12 digits.",
"পিন আবার লিখুন":"Confirm PIN",
"দুটি পিন মিলছে না।":"The PINs do not match.",
"পিন বা পুরোনো পাসওয়ার্ড":"PIN or existing password",
"যেকোনো ফোনে এই ইউজারনেম ও পিন দিয়ে নিজের খাতায় ফিরতে পারবেন।":"Use this username and PIN on any phone to open your ledger.",
"সদস্যরা ইউজারনেম ও পিন দিয়ে প্রবেশ করুন। অ্যাডমিনরা ইমেইল ও পাসওয়ার্ড দিন।":"Members sign in with a username and PIN. Admins use their email and password.",
"ভাষা":"Language","ফিল্টার":"Filters","প্রোফাইল ছবি পরিবর্তন করুন":"Change profile photo","ছবি সরান":"Remove photo","ছবি সংরক্ষিত হয়েছে।":"Photo saved.","ছবি সরানো হয়েছে।":"Photo removed.","১২ এমবি পর্যন্ত ছবি বেছে নিন।":"Choose an image up to 12 MB.",
'হোম':'Home','বাজার':'Purchases','রিপোর্ট':'Reports','সদস্য':'Members','সেটিংস':'Settings','প্রধান মেনু':'Main navigation','খবর':'Activity','বাজারের খাতা':'Shared ledger','আমার খাতা':'My ledger','আমার অ্যাকাউন্ট':'My account','এ মাসে মোট বাজার':'Total spent this month','আপনার ভাগ':'Your share','আপনার বাকি':'Your balance','মোট বাজারে আপনার অংশ':'Your share of total purchases','+ বাজার লিখুন':'+ Add purchase','মাসিক হিসাব':'Monthly report','দেনা–পাওনা':'Balances','দেনা-পাওনা':'Balances','বিস্তারিত দেখুন':'View details','আপনি পাবেন':'You receive','আপনাকে দেবেন':'Owes you','আপনাকে দিতে হবে':'You owe','আপনি দেবেন':'You pay','দিয়েছি':'Paid','কে কত বাজার করেছেন':'Spending by member','এই মাস':'This month','সাম্প্রতিক বাজার':'Recent purchases','সব দেখুন':'View all','এখনও কোনো হিসাব নেই':'No records yet','এ মাসে এখনও কোনো বাজার নেই':'No purchases this month','এ মাসে কোনো বাজার নেই':'No purchases this month','প্রথম বাজারটি লিখে শুরু করুন।':'Add your first purchase.','সদস্য আমন্ত্রণ করুন':'Invite members','লিংক পাঠিয়ে ইমেইল অ্যাকাউন্ট ছাড়াই সদস্য যোগ করুন।':'Invite members using a link without email.','আমন্ত্রণ লিংক তৈরি করুন →':'Create invitation →','এই মাসের দেনা–পাওনা মিটেছে ✓':'Settled this month ✓','পরিশোধ হিসাব থেকে কমবে প্রাপক নিশ্চিত করার পর।':'Payments count after the recipient confirms.','মনে করিয়ে দিন':'Remind','হ্যাঁ, পেয়েছি':'Yes, received','রিপোর্টে দেখুন':'View report','আজ মনে করানো হয়েছে ✓':'Reminded today ✓',
'বাজারের তালিকা':'Purchase list','বাজার খুঁজুন':'Search purchases','কী কিনেছেন খুঁজুন…':'Search products…','ক্রেতা অনুযায়ী':'Filter by buyer','সব ক্রেতা':'All buyers','কিছু পাওয়া যায়নি':'No results','সব বাজার দেখুন':'Show all purchases','ক্রেতা:':'Buyer:','যাঁদের ভাগে:':'Shared by:','পরিবর্তনের ইতিহাস (':'Change history (','কেউ':'Unknown','সংশোধন':'Edit','মুছুন':'Delete','+ বাজার যোগ করুন':'+ Add purchase','বাজার যোগ করুন':'Add purchase','বাজার সংশোধন':'Edit purchase','বাজারটি পাওয়া যায়নি।':'Purchase unavailable.','পণ্যের নাম':'Product name','চাল':'Rice','দাম':'Price','পণ্য সরান':'Remove product','+ আরেকটি পণ্য যোগ করুন':'+ Add another product','মোট':'Total','বাজারের তারিখ':'Purchase date','কারা ভাগে আছেন':'Share breakdown','টাকা লিখলে প্রত্যেকের ভাগ এখানে দেখাবে।':'Enter prices to see each member’s share.','ঐ তারিখে খাওয়ায় সক্রিয় সবাই সমান ভাগ করবেন।':'Active members on this date share the cost equally.','বাজারটি মুছুন':'Delete purchase','এই তারিখ বন্ধ। অন্য তারিখ বেছে নিন।':'This date is closed. Choose another date.','সংশোধন সংরক্ষণ করুন':'Save changes','সংরক্ষণ করুন':'Save','প্রতিটি পণ্যের নাম ও দাম দিন।':'Enter each product name and price.','বাজার যোগ হয়েছে।':'Purchase saved.','সংশোধন সংরক্ষিত হয়েছে।':'Changes saved.','মুছে ফেলা হয়েছে।':'Deleted.','বাজারটি মুছবেন?':'Delete this purchase?','মুছে ফেললে সবার হিসাব থেকে এটি বাদ যাবে।':'This purchase will be removed from everyone’s balance.','হ্যাঁ, মুছুন':'Yes, delete',
'গ্রুপ বদলান':'Switch group','আগের মাস':'Previous month','পরের মাস':'Next month','চূড়ান্ত':'Finalized','খসড়া':'Open','মিটেছে ✓':'Settled ✓','পাবেন':'Receivable','দেবেন':'Payable','মিটেছে':'Settled','মাসিক রিপোর্ট':'Monthly report','পণ্যভিত্তিক রিপোর্ট':'Product report','পণ্য খুঁজুন':'Search products','ক্রেতা':'Buyer','সব সদস্য':'All members','তারিখ':'Date','সব পণ্য দেখুন':'Show all products','পণ্য':'Product','কতবার':'Times bought','মোট খরচ':'Total cost','সর্বমোট':'Grand total','কোনো পণ্য পাওয়া যায়নি।':'No products found.','মোট বাজার':'Total purchases','এখনো বাকি:':'Outstanding:','পরিশোধ প্রাপক নিশ্চিত করলে অবশিষ্ট হিসাব কমবে।':'Outstanding balance decreases after payment confirmation.','সব হিসাব মিটেছে ✓':'All settled ✓','সবার হিসাব মিটেছে ✓':'All settled ✓','এই মাসের মোট হিসাবে খোলা ও বন্ধ তারিখের বাজার রয়েছে।':'Monthly totals include open and closed dates.','সারাংশ শেয়ার করুন':'Share summary','PDF / প্রিন্ট':'PDF / Print','কে কাকে কত দেবেন':'Who owes whom','এখনও কোনো দেনা-পাওনা নেই':'No outstanding balances','আপনি':'You','আপনাকে':'You','পরিশোধ লিখুন':'Record payment','+ অন্য পরিশোধ লিখুন':'+ Record another payment','কে কত বাজার করেছেন, কার ভাগ কত':'Member purchases and shares','খুলুন / বন্ধ করুন':'Expand / collapse','ভাগ':'Share','পরিশোধ দিয়েছেন':'Paid','পরিশোধ পেয়েছেন':'Received','পরিশোধের তালিকা':'Payments','নিশ্চিতের অপেক্ষায়':'Pending','নিশ্চিত':'Confirmed','প্রাপক পাননি বলেছেন':'Rejected','বাতিল':'Cancelled','অনিশ্চিত থেকে গেছে':'Expired','পাইনি':'Not received','লেখাটি বাতিল করুন':'Cancel payment','সংশোধনের অনুরোধ':'Correction requests','সমন্বয় ভুক্তি':'Adjustments','+ সমন্বয় যোগ করুন':'+ Add adjustment','সমন্বয় যোগ করুন':'Add adjustment','বাজার বন্ধের তারিখ':'Date to close','এই তারিখ বন্ধ করুন':'Close this date','বন্ধ':'Closed','তারিখ বন্ধ করুন':'Close date','তারিখ বন্ধ হয়েছে।':'Date closed.','কাকে দিয়েছেন':'Recipient','থাক':'Cancel','লিখে রাখুন':'Save','যাঁর দেনা কমবে':'Debtor','যাঁর পাওনা কমবে':'Creditor','কারণ (সবাই দেখবে)':'Reason (visible to all)','যোগ করুন':'Add',
'সদস্য ও আমন্ত্রণ':'Members & invitations','সদস্য (':'Members (','জন)':'members)','(আমি)':'(me)','যোগ দিয়েছেন':'Joined','ছেড়েছেন':'Left','বিরতিতে':'Paused','সক্রিয়':'Active','অ্যাডমিন':'Admin','সরান':'Remove','খাওয়ার বিরতি':'Meal break','ছুটিতে থাকলে বিরতি দিন। বিরতির প্রথম দিন থেকে আপনার ভাগ বন্ধ থাকবে, ফেরার দিন থেকে আবার শুরু হবে।':'Pause your share while away. Your share resumes on your return date.','ফেরার তারিখ ঠিক হয়নি':'No return date set','আজ ফিরেছি':'Returned today','+ বিরতি দিন':'+ Pause membership','নোটিফিকেশন':'Notifications','কেউ বাজার যোগ করলে বা পরিশোধ লিখলে ফোনে জানানো হবে। বন্ধ থাকলেও অ্যাপের ভেতরে “খবর” ঠিকই দেখা যাবে।':'Receive purchase and payment notifications. Activity remains available in the app.','পুশ নোটিফিকেশন বন্ধ করুন':'Disable notifications','পুশ নোটিফিকেশন চালু করুন':'Enable notifications','পরীক্ষামূলক নোটিফিকেশন পাঠান':'Send test notification','এই ব্রাউজারে পুশ নোটিফিকেশন চলবে না।':'Push notifications are unavailable in this browser.','খাতা ও অ্যাকাউন্ট':'Ledger & account','অ্যাডমিনের দায়িত্ব অন্যকে দিন':'Transfer admin role','+ আরেকটি গ্রুপ খুলুন বা যোগ দিন':'+ Create or join another group','লগআউট':'Log out','বিপজ্জনক কাজ':'Danger zone','এগুলো করার আগে নিশ্চিত হয়ে নিন। প্রতিটির আগে আরেকবার জিজ্ঞেস করা হবে।':'These actions require confirmation.','এই গ্রুপ ছেড়ে যান':'Leave group','পুরো গ্রুপ মুছে ফেলুন':'Delete group','বিরতির প্রথম দিন':'First day away','ফেরার দিন (জানা থাকলে)':'Return date (optional)','এই দিন থেকে আবার ভাগে থাকবেন':'Your share resumes on this date','এগিয়ে যান':'Continue','নতুন অ্যাডমিন':'New admin','দায়িত্ব দিন':'Transfer role','সদস্য যোগ করুন':'Add member','প্রতিটি লিংক একজন নতুন সদস্য একবার ব্যবহার করতে পারবেন।':'Each invitation can be used once by one new member.','সদস্যের নাম':'Member name','যেমন: নাসির':'e.g. Nasir','আমন্ত্রণ লিংক তৈরি করুন':'Create invitation','আমন্ত্রণ':'Invitation','নতুন ফোন':'New device','মেয়াদ:':'Expires:','লিংক কপি':'Copy link','শেয়ার করুন':'Share','লিংক বাতিল':'Cancel link','লিংক বাতিল করবেন?':'Cancel invitation?','বাতিল করুন':'Cancel',
'গ্রুপের সর্বশেষ খবর':'Latest group activity','খবরের ধরন':'Activity type','সব':'All','পরিশোধ':'Payments','আমার':'Mine','এখনও কোনো খবর নেই':'No activity yet','ফিরে যান':'Back','← ফিরে যান':'← Back','শুরুতে ফিরুন':'Back to start','সাইন আউট':'Log out','সাইন ইন':'Sign in','সাইন ইন করুন':'Sign in','নতুন অ্যাকাউন্ট':'New account','নতুন খাতা তৈরি করুন':'Create ledger','আমার খাতা খুলুন':'Open my ledger','আমন্ত্রণ টোকেন দিয়ে যোগ দিন':'Join with invitation token','পুরোনো সদস্যের লগইন তৈরি করুন':'Set up existing member login','আপনার নাম':'Your name','ইউজারনেম':'Username','ইউজারনেম বা ইমেইল':'Username or email','ইমেইল':'Email','পাসওয়ার্ড':'Password','পাসওয়ার্ড বদলান':'Change password','পাসওয়ার্ড ভুলে গেছেন?':'Forgot password?','নতুন পাসওয়ার্ড':'New password','নতুন পাসওয়ার্ড দিন':'Set new password','পাসওয়ার্ড আবার লিখুন':'Repeat password','পাসওয়ার্ড সংরক্ষণ করুন':'Save password','অ্যাকাউন্ট তৈরি করুন':'Create account','অ্যাকাউন্ট খুলুন':'Create account','খাতা খুলুন':'Open ledger','খাতার নাম':'Ledger name','হিসাবের মুদ্রা':'Currency','খাতা তৈরি করুন':'Create ledger','আমন্ত্রণ টোকেন':'Invitation token','যোগ দিন':'Join','সদস্যের লগইন তৈরি করুন':'Create member login','লগইন সংরক্ষণ করুন':'Save login','ইংরেজি অক্ষর, সংখ্যা বা আন্ডারস্কোর':'Letters, numbers or underscore','সদস্য হলে ইউজারনেম, অ্যাডমিন হলে ইমেইল দিয়ে প্রবেশ করুন।':'Members use a username; admins use email.','আবার চেষ্টা করুন':'Try again','সংযোগে সমস্যা':'Connection problem','খাতা লোড করা যায়নি':'Unable to load ledger','লোড হচ্ছে':'Loading','না, থাক':'Cancel','হ্যাঁ':'Yes','কিছু একটা ভুল হয়েছে।':'Something went wrong.','নিশ্চিত করা হয়েছে।':'Confirmed.','সারাংশ কপি হয়েছে।':'Summary copied.','শেয়ার করা যায়নি।':'Unable to share.','লিংক কপি হয়েছে।':'Link copied.',
'মাসের হিসাব':'Monthly balance','খাতার কাজ':'Ledger actions','এই মাসের দেনা পাওনা':'Monthly balances','আপনার লেখা':'Your recorded','-এর নিশ্চিতের অপেক্ষায় আছে।':'is awaiting confirmation.','দিয়েছেন বলে জানিয়েছেন। টাকা পেলে নিশ্চিত করুন।':'reported a payment. Confirm when received.','· ভাগ':'· Share','এর বাজার':'purchases','সদস্যের আমন্ত্রণ টোকেন দিন':'Enter member invitation token','এই অ্যাকাউন্টে এখনও কোনো খাতা নেই। নতুন খাতা তৈরি করুন অথবা সদস্য হিসেবে অ্যাডমিনের আমন্ত্রণ লিংক খুলুন।':'No ledgers yet. Create one or join using an admin invitation.','লগইন যাচাই করা যায়নি। নেটওয়ার্ক দেখে আবার চেষ্টা করুন।':'Could not verify sign-in. Check your connection and retry.',
'একসঙ্গে থাকলে বাজারের হিসাব সবার কাছে পরিষ্কার':'Keep shared expenses clear for everyone','সবার বাজার,':'Shared purchases,','এক খাতায়।':'one ledger.','কে কত টাকার বাজার করলেন, আর কার ভাগে কত পড়ল—একসঙ্গে হিসাব রাখুন।':'Track who bought what and how much everyone owes.','সদস্য হিসেবে যোগ দিতে অ্যাডমিনের পাঠানো লিংক খুলুন।':'Open the invitation link from your admin to join.','আপনার অ্যাকাউন্ট':'Your account','নতুন খাতা খুলতে অ্যাকাউন্ট তৈরি করুন অথবা আপনার অ্যাকাউন্টে সাইন ইন করুন।':'Create an account or sign in to open a new ledger.','ইমেইল চেক করুন':'Check email','আবার পাঠান':'Resend','পাসওয়ার্ড পুনরুদ্ধার':'Password recovery','অন্তত ৬ অক্ষর':'At least 6 characters','লিংক পাঠান':'Send link','সাইন ইনে ফিরুন':'Back to sign in','আপনার বাজারের খাতা':'Your purchase ledger','যেমন: রিয়াদের বাজার':'e.g. Riyadh groceries','যে নামে সদস্যরা আপনাকে চিনবেন':'Name other members recognize','আপনি এই খাতার অ্যাডমিন হবেন। খাতা তৈরির পর সদস্যদের আমন্ত্রণ জানাতে পারবেন।':'You will be the ledger admin and can invite members after creating it.','খাতার আমন্ত্রণ':'Ledger invitation','এই খাতায় যোগ দিন':'Join this ledger','অন্য অ্যাকাউন্ট ব্যবহার করুন':'Use another account','এখন থাক':'Cancel','অ্যাকাউন্ট মুছুন':'Delete account','আমার অ্যাকাউন্ট মুছে ফেলুন':'Delete my account','আপনার অ্যাকাউন্ট মুছবেন?':'Delete your account?','অ্যাকাউন্ট সুরক্ষিত করুন':'Secure account','আপনার ইমেইল':'Your email','ইমেইল যোগ করুন':'Add email','পুরোনো সদস্যের লগইন':'Existing member login','আগের সদস্য সেশন খুলুন':'Open previous member session','ইউজারনেম দিয়ে প্রবেশ করুন':'Sign in with username','পরের বার এই ইউজারনেম ও পাসওয়ার্ড দিয়ে একই খাতায় ফিরবেন।':'Use this username and password to return to your ledger.','লিংক যাচাই হচ্ছে…':'Checking link…','আপনাকে এই খাতায় আমন্ত্রণ জানানো হয়েছে।':'You have been invited to this ledger.','আমার খাতা ফিরিয়ে আনুন':'Restore my ledger','এই ডিভাইসের খাতায় ফিরুন':'Return to this device’s ledger','সদস্য হিসেবে যোগ দিতে অ্যাডমিনের পাঠানো একবার ব্যবহারযোগ্য টোকেন দিন।':'Enter your one-time invitation token from the admin.','সম্পূর্ণ আমন্ত্রণ টোকেন দিন।':'Enter the complete invitation token.','আগের ইমেইল অ্যাকাউন্টে প্রবেশ করুন':'Sign in to your email account',
'পরিবর্তনের ইতিহাস আনা যায়নি। আবার খুলে চেষ্টা করুন।':'Unable to load history. Reopen and try again.','লেখা হয়েছে':'Created','সংশোধন হয়েছে (আগে ছিল)':'Edited (previous value)','মুছে ফেলা হয়েছে (আগে ছিল)':'Deleted (previous value)','টি বাজার, মোট':'purchases, total','০':'0','৯+':'9+','(খসড়া)':'(Open)','(চূড়ান্ত)':'(Finalized)','চূড়ান্ত করেছেন':'Closed by','কে কাকে কত দেবেন:':'Who owes whom:','এই দিনের খরচ ও ভাগ সংরক্ষিত থাকবে। একই সদস্যরা অন্য তারিখে বাজার লিখতে পারবেন।':'This day’s costs and shares will be frozen. Members can still add purchases on other dates.','পেয়েছেন':'Received','সমন্বয়':'Adjustment','জানানো হয়েছে।':'Reported.','বাতিল করা হয়েছে।':'Cancelled.','চূড়ান্ত হয়ে যাওয়া আগের মাসের ভুল সরাসরি বদলানো যায় না। এখানে চলতি মাসে একটি নিশ্চিত সমন্বয় যোগ করে দুজনের হিসাব শুধরে নিন।':'Correct previous finalized balances by adding a confirmed adjustment for two members this month.','· বন্ধ ·':'· Closed ·','অপেক্ষায়':'Pending','অনুমোদিত':'Approved','অনুরোধ করেছেন':'Requested by','কী':'Description','টাকা':'Amount','যে বাজার মুছবে':'Purchase to delete','আগে ছিল':'Previous value','এই সদস্যদের ভাগ কমবে:':'These members’ shares will decrease:','নতুন ভাগ:':'New shares:','আগের ভাগ:':'Previous shares:','কাকে দিয়েছেন বেছে নিন।':'Select a recipient.','পরিশোধের টাকা লিখুন।':'Enter payment amount.','পরিশোধ লেখা হয়েছে। প্রাপক নিশ্চিত করলে হিসাবে যোগ হবে।':'Payment saved. It counts after confirmation.','প্রাপকের কাছে নিশ্চিত করার অনুরোধ যাবে। তিনি নিশ্চিত করার পরই আপনার বাকি কমবে।':'The recipient will receive a confirmation request. Your balance changes after confirmation.','দুজন আলাদা সদস্য বেছে নিন।':'Select two different members.','টাকার পরিমাণ লিখুন।':'Enter an amount.','কারণ লিখুন।':'Enter a reason.','সমন্বয় যোগ হয়েছে।':'Adjustment added.','যেমন: নভেম্বরে চাল দুবার ধরা পড়েছিল':'e.g. Rice was counted twice in November','নতুন বাজার যোগ':'Add purchase','বাজার মোছা':'Delete purchase',
'গ্রুপ ছাড়বেন?':'Leave group?','হ্যাঁ, গ্রুপ ছাড়ব':'Yes, leave group','আপনি গ্রুপ ছেড়েছেন।':'You left the group.','সরিয়ে দিন':'Remove','পুরো গ্রুপ মুছে ফেলবেন?':'Delete entire group?','চিরতরে মুছুন':'Delete permanently','গ্রুপ মুছে ফেলা হয়েছে।':'Group deleted.','বিরতি নিশ্চিত করবেন?':'Confirm pause?','বিরতি দিন':'Pause','বিরতি সংরক্ষিত হয়েছে।':'Pause saved.','দায়িত্ব দিয়ে গ্রুপ ছেড়েছেন।':'Role transferred and group left.','অ্যাডমিনের দায়িত্ব দেওয়া হয়েছে।':'Admin role transferred.','ছাড়ার আগে দায়িত্ব দিন':'Transfer role before leaving','অ্যাডমিনের দায়িত্ব দিন':'Transfer admin role','আপনি একমাত্র অ্যাডমিন, তাই গ্রুপ ছাড়ার আগে অন্য একজনকে অ্যাডমিন বানাতে হবে।':'Transfer the admin role before leaving.','শেষ — নতুন লিংক বানান':'Expired — create a new link','আপনি এই গ্রুপ ছেড়েছেন। আগের হিসাব দেখা ও বাকি টাকা মেটানো যাবে।':'You left this group. You can view previous balances and settle outstanding payments.','নোটিফিকেশন বন্ধ করা হয়েছে।':'Notifications disabled.','নোটিফিকেশন চালু হয়েছে।':'Notifications enabled.','আজ থেকে আবার খাওয়ায় ফিরছেন।':'Your share resumes today.','ফেরার তারিখ শুরুর তারিখের পরে হতে হবে।':'Return date must be after the start date.'
  ,'সদস্যভিত্তিক দেনা-পাওনা':'Member balances','বিস্তারিত রিপোর্ট':'Detailed report','সদস্যের হিসাব পাওয়া যায়নি':'No member balances found',
  'মাসভিত্তিক বাজারের তুলনা':'Monthly spending trend','শেষ ৬ মাস':'Last 6 months','সর্বশেষ মাসের বাজার':'Latest month spending','আগের মাসের তুলনায়':'vs previous month','আগের মাসের তথ্য নেই':'No previous month data','এখনও মাসভিত্তিক হিসাব নেই':'No monthly data yet',
  'মাসিক বাজেট':'Monthly budget','বাজেট':'Budget','বাজেট পরিবর্তন':'Edit budget','বাজেটের পরিমাণ':'Budget amount','বাজেট সংরক্ষণ':'Save budget','বাজেট সরান':'Remove budget','বাজেট শূন্যের বেশি হতে হবে।':'Budget must be greater than zero.','মাসিক বাজেট সংরক্ষিত হয়েছে।':'Monthly budget saved.','মাসিক বাজেট সরানো হয়েছে।':'Monthly budget removed.','চলতি মাসের জন্য মোট বাজারের সীমা নির্ধারণ করুন। ৮০% হলে সতর্কতা দেখাবে।':'Set a total spending limit for this month. A warning appears at 80%.','বর্তমান বাজেট':'Current budget','অবশিষ্ট বাজেট':'Budget remaining','বাজেট অতিক্রম':'Over budget by','বাজেটের ব্যবহার':'Budget usage','মাসিক বাজেট অতিক্রম হয়েছে।':'Monthly budget exceeded.','সতর্কতা: বাজেটের ৮০% ব্যবহার হয়েছে।':'Warning: 80% of the budget has been used.','শুধু অ্যাডমিন বাজেট পরিবর্তন করতে পারবেন।':'Only an admin can change the budget.'

  ,'দৈনিক খরচের বিশ্লেষণ':'Daily spending insights'
  ,'স্মার্ট খরচের বিশ্লেষণ':'Smart spending insights'
  ,'দৈনিক হিসাব':'Daily overview'
  ,'আজকের খরচ':"Today's spending"
  ,'মাসের দৈনিক গড়':'Monthly daily average'
  ,'দৈনিক গড় খরচ':'Average daily spend'
  ,'সবচেয়ে বেশি খরচের দিন':'Highest-spending day'
  ,'আজ খরচ বেশি হয়েছে':'High spending today'
  ,'আজকের খরচ দৈনিক গড়ের অন্তত ১.৫ গুণ।':"Today's spending is at least 1.5× the daily average."
  ,'এই মাসে দৈনিক খরচের তথ্য নেই।':'No daily spending data this month.',


'আমার হিসাব':'My settlement',
'আমাকে দিতে হবে':'I need to pay',
'আমি পাব':'I will receive',
'আমার পাঠানো অপেক্ষায়':'Sent by me · pending',
'আমার কাছে অপেক্ষায়':'Sent to me · pending',
'অপেক্ষমাণ পরিশোধ প্রাপক নিশ্চিত না করা পর্যন্ত বাকি হিসাব থেকে কমবে না।':'Pending payments do not reduce balances until the recipient confirms.',
'নোট (ঐচ্ছিক)':'Note (optional)',
'নোট':'Note',
'যেমন: বিকাশে পাঠানো হয়েছে':'e.g. Sent via mobile banking',
  'দেনা-পাওনা ও পরিশোধ':'Settlements & payments'
  ,'হিসাব':'Settlements'
  ,'এই মাসে মোট বাকি':'Total outstanding this month'
  ,'মোট বাকি':'Total outstanding'
  ,'চলমান হিসাব':'In progress'
  ,'পেমেন্ট হিস্ট্রি':'Payment history'
  ,'আপনার করণীয়':'Action needed'
  ,'আপনার কাছে নিশ্চিতের অপেক্ষায়':'Awaiting your confirmation'
  ,'আপনার পাঠানো অপেক্ষায়':'Sent by you · pending'
  ,'আপনি':'You'
  ,'পেমেন্ট ফিল্টার':'Payment filter'
  ,'সদস্য বা নোট খুঁজুন':'Search member or note'
  ,'এই ফিল্টারে কোনো পরিশোধ নেই।':'No payments match this filter.'
  ,'এখনও কোনো পরিশোধ লেখা হয়নি':'No payments recorded yet'
  ,'+ পরিশোধ লিখুন':'+ Record payment'
  ,'+ অন্য পরিশোধ লিখুন':'+ Record another payment'
  ,'দেনা-পাওনার সারাংশ':'Settlement summary'
  ,'প্রত্যাখ্যাত':'Rejected'
  ,'এই মাস চূড়ান্ত হওয়ার সময় কিছু পরিশোধ নিশ্চিত হয়নি। সেগুলো হিসাবে ধরা হয়নি।':'Some payments were unconfirmed when this month was finalized. They were not included in the balance.'
  ,'বিস্তারিত দেনা-পাওনা আলাদা হিসাব ট্যাবে দেখুন।':'See the separate Settlements tab for detailed balances and payments.'


  ,'মোট বাকি (আগের বকেয়াসহ)':'Total outstanding (including carried balance)'
  ,'আগের মাস থেকে Carry Forward':'Carried forward from previous month'
  ,'আগের বকেয়া':'Previous balance'
  ,'এই মাসের পরিবর্তন':'This month'
  ,'বর্তমান মোট বাকি':'Current total balance'
  ,'আগের মাস থেকে কোনো বকেয়া Carry Forward হয়নি।':'No balance was carried forward from the previous month.'
  ,'আগের মাসের কেনাকাটা পুনরায় যোগ করা হয় না; শুধু বকেয়া ব্যালেন্স বহন করা হয়।':'Previous month purchases are not added again; only the outstanding balance is carried forward.'
  ,'মাসের হিসাব এখনো চূড়ান্ত হয়নি। আগের মাস Finalize করলে তার বকেয়া এখানে যুক্ত হবে।':'The previous month is not finalized yet. Its outstanding balance will appear here after it is finalized.'
  ,'পাবেন':'To receive'
  ,'দিতে হবে':'To pay'
  ,'মাস চূড়ান্ত ও বকেয়া Carry Forward':'Finalize month and carry forward balance'
  ,'মাসের রিপোর্ট স্থায়ীভাবে সংরক্ষণ হবে। চূড়ান্ত পাওনা-দেনা পরের মাসের Opening Balance হবে। আগে সব পেমেন্ট নিশ্চিত বা নিষ্পত্তি করুন।':'The monthly report will be permanently saved. The closing balance will become the next month’s opening balance. Confirm or resolve payments first.'
  ,'অপেক্ষমাণ আইটেম আছে। Force Finalize করলে পেমেন্ট Expired এবং সংশোধন Rejected হবে।':'Pending items exist. Force Finalize will expire pending payments and reject pending corrections.'
  ,'মাস চূড়ান্ত করুন ও বকেয়া বহন করুন':'Finalize month and carry forward'
  ,'মাসের হিসাব চূড়ান্ত করবেন?':'Finalize this month?'
  ,'চূড়ান্ত রিপোর্ট স্থায়ী হবে। বাকি টাকা পরের মাসের Opening Balance হবে।':'The final report will be permanent. Outstanding balances will become the next month’s opening balance.'
  ,'চূড়ান্ত করুন':'Finalize'
  ,'টি অপেক্ষমাণ পেমেন্ট':'pending payments'
  ,'টি সংশোধনের অনুরোধ':'pending corrections'
  ,'মাস চূড়ান্ত করা যায়নি। অপেক্ষমাণ আইটেমগুলো আবার দেখুন।':'Could not finalize the month. Review pending items and try again.'
  ,'মাস চূড়ান্ত হয়েছে। বকেয়া পরের মাসে Carry Forward হবে।':'Month finalized. Outstanding balances will carry forward to the next month.'


  ,'সদস্যভিত্তিক আর্থিক রিপোর্ট':'Member financial report'
  ,'Opening balance':'Opening balance'
  ,'Confirmed payments':'Confirmed payments'
  ,'বাজারের পার্থক্য ও প্রকৃত দেনা-পাওনা আলাদা। নিচের ব্যালেন্সে Opening balance এবং নিশ্চিত পরিশোধ অন্তর্ভুক্ত।':'Purchase contribution difference and actual settlement balance are different. The balance below includes opening balance and confirmed payments.'
  ,'সদস্য':'Member'
  ,'বাজার করেছেন':'Purchased'
  ,'ভাগ':'Share'
  ,'শুরুতে বাকি':'Opening balance'
  ,'পাঠিয়েছেন':'Sent'
  ,'পেয়েছেন':'Received'
  ,'বর্তমান ব্যালেন্স':'Current balance'
  ,'সাবেক সদস্য':'Former member'
  ,'মিটেছে':'Settled'
  ,'নোট: পাঠিয়েছেন ও পেয়েছেন—শুধু নিশ্চিত পেমেন্ট। অপেক্ষমাণ পেমেন্ট ব্যালেন্সে যোগ হয়নি।':'Sent and received include confirmed payments only. Pending payments are not included in the balance.'
  ,'মাসভিত্তিক বাজারের তুলনা':'Monthly spending trend'
  ,'শেষ ৬ মাস':'Last 6 months'
  ,'রিপোর্ট লোড হচ্ছে…':'Loading reports…'
  ,'সর্বশেষ মাসের বাজার':'Latest month spending'
  ,'আগের মাসের তুলনায়':'Compared with previous month'
  ,'এখনও মাসভিত্তিক হিসাব নেই':'No monthly data yet'
  ,'দৈনিক খরচের বিশ্লেষণ':'Daily spending analysis'
  ,'দিনে বাজার':'days with purchases'
  ,'দৈনিক গড় খরচ':'Average daily spend'
  ,'সবচেয়ে বেশি খরচের দিন':'Highest-spending day'
  ,'এই মাসে দৈনিক খরচের তথ্য নেই।':'No daily spending data this month.'
  ,'পেমেন্ট ও অডিট হিস্ট্রি':'Payments and audit history'
  ,'নিশ্চিত পেমেন্ট':'Confirmed payments'
  ,'অপেক্ষমাণ':'Pending'
  ,'সংশোধন':'Corrections'
  ,'এখনও কোনো পরিশোধ লেখা হয়নি':'No payments recorded yet'
  ,'কারণ উল্লেখ নেই':'No reason provided'
  ,'বন্ধ দিনের রিপোর্ট':'Closed-date reports'
  ,'CSV / Excel Export':'CSV / Excel Export'
  ,'খসড়া':'Draft'
  ,'চূড়ান্ত':'Finalized'
  ,'confirmed':'Confirmed'
  ,'pending':'Pending'
  ,'rejected':'Rejected'
  ,'cancelled':'Cancelled'
  ,'expired':'Expired'

  ,'শুরুর ব্যালেন্স':'Opening balance'
  ,'নিশ্চিত পরিশোধ':'Confirmed payments'
  ,'CSV / Excel ডাউনলোড':'Download CSV / Excel'
  ,'নিশ্চিত':'Confirmed'
  ,'প্রত্যাখ্যাত':'Rejected'
  ,'মেয়াদ শেষ':'Expired'
  ,'বাতিল':'Cancelled'

  ,'মোট পণ্য':'Products'
  ,'মোট পণ্য খরচ':'Total product spend'
  ,'সর্বোচ্চ খরচের পণ্য':'Highest-spend product'
  ,'এই মাসের পরিবর্তন':'This month movement'

  // Copy audit: complete English labels for the reviewed screens
  ,'আরও':'More'
  ,'মেনু বন্ধ করুন':'Close menu'
  ,'আরও মেনু':'More menu'
  ,'টি অপেক্ষমাণ পরিশোধ — হিসাব ট্যাবে দেখুন':'pending payment(s) — view in Settlements'
  ,'টি অপেক্ষায়':'pending'
  ,'দৈনিক বাজার':'Daily purchases'
  ,'প্রেরক':'Sender'
  ,'পরিমাণ':'Amount'
  ,'অবস্থা':'Status'
  ,'সংশোধনের ইতিহাস':'Correction history'
  ,'অনুরোধকারী':'Requested by'
  ,'কারণ':'Reason'
  ,'আরও হিসাব দেখুন':'View more details'
  ,'সংশোধন ও অডিট হিস্ট্রি':'Corrections & audit history'
  ,'বিস্তারিত পেমেন্ট হিস্ট্রি ও নিশ্চিতকরণ হিসাব ট্যাবে দেখুন।':'View payment history and confirmations in Settlements.'
  ,'হিসাব খুলুন':'Open Settlements'
  ,'CSV ডাউনলোড':'Download CSV'
  ,'আগের মাসের বকেয়া':'Previous month balance'
  ,'আপনার হিসাব':'Your balance'
  ,'নির্বাচিত মাসের মোট বাজারের সীমা নির্ধারণ করুন। ৮০% হলে সতর্কতা দেখাবে।':'Set a spending limit for the selected month. A warning appears at 80%.'
  ,'নির্বাচিত মাসের বাজেট':'Budget for selected month'

};
export function t(value){
  if(current!=='en'||typeof value!=='string')return value;
  const trimmed=value.trim();
  return english[trimmed] ? value.replace(trimmed,english[trimmed]) : value;
}
