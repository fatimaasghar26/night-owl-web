// siteContent.js — the text shown on the public pages, kept out of the JSX
// so pages stay short and content is easy to edit in one place.

// 4 steps shown on Home ("How it works") and expanded on the How It Works page
export const STEPS = [
  {
    icon: 'idCard',
    title: 'Verify',
    short: 'Sign up with your university email or phone OTP and your CNIC.',
    detail:
      'Every user verifies with a university email (.edu.pk) or a phone OTP, and enters their CNIC. ' +
      'The last CNIC digit tells us gender (odd = male, even = female). We only keep the last 4 digits.',
  },
  {
    icon: 'mapPin',
    title: 'Post a walk',
    short: 'Add your start point, destination and departure time.',
    detail:
      'Tell Night Owl where you are starting, where you are going and when you plan to leave. ' +
      'Your trip stays private until you are matched.',
  },
  {
    icon: 'users',
    title: 'Get matched',
    short: 'We pair you with a verified walker of the same gender on a similar route.',
    detail:
      'Night Owl finds same-gender users starting within 1 km of you, going to within 1.5 km of your ' +
      'destination, and leaving within 30 minutes. Women are matched only with women, men only with men.',
  },
  {
    icon: 'walk',
    title: 'Walk together',
    short: 'Meet up, walk together and share live location with your trusted circle.',
    detail:
      'Chat to agree on a meeting point, then start the walk. You both share live location with each ' +
      'other and with your trusted circle until you tap "Arrived safely".',
  },
]

// Feature cards on the Home page
export const FEATURES = [
  { icon: 'users', title: 'Same-gender matching', text: 'Women walk with women, men with men — detected from verified CNIC.' },
  { icon: 'mapPin', title: 'Live tracking', text: 'Your walking partner and trusted circle see your live location.' },
  { icon: 'alert', title: 'SOS alerts', text: 'One tap alerts your trusted circle with your exact location.' },
  { icon: 'clock', title: 'Arrival check', text: "If you don't confirm arrival in time, your contacts are alerted." },
  { icon: 'heart', title: 'Trusted circle', text: 'Family and friends follow your walk from the Night Owl website.' },
  { icon: 'shield', title: 'Verified users', text: 'University email or phone OTP plus CNIC — no anonymous accounts.' },
]

// Mock numbers for the statistics strip
export const STATS = [
  { value: '2,450+', label: 'Safe walks completed' },
  { value: '1,180', label: 'Active users' },
  { value: '6', label: 'Cities' },
  { value: '98%', label: 'Arrived on time' },
]

// Testimonials carousel (sample quotes for the prototype)
export const TESTIMONIALS = [
  {
    quote: 'My evening lab ends at 7 pm. Now I walk to Lalarukh Colony with another student instead of alone.',
    name: 'Ayesha K.',
    role: 'BS Software Engineering student, Wah Cantt',
  },
  {
    quote: 'I can see on the website when my daughter reaches home. That peace of mind means everything.',
    name: 'Nasreen B.',
    role: 'Parent and trusted-circle member',
  },
  {
    quote: 'After my late shift at POF Hospital I get matched with a colleague going the same way.',
    name: 'Hira S.',
    role: 'Staff nurse, Wah Cantt',
  },
]

// Pakistani emergency helplines (used on Safety page, footer and alert banners)
export const HELPLINES = [
  { name: 'Police', number: '15', text: 'Crime, harassment or any immediate danger.' },
  { name: 'Rescue', number: '1122', text: 'Medical emergencies, accidents and fire.' },
  { name: 'Madadgar', number: '1098', text: 'Help for women and children facing violence or abuse.' },
]

// Safety tips, grouped
export const SAFETY_TIPS = [
  {
    title: 'Before you leave',
    tips: [
      'Charge your phone and keep mobile data on.',
      'Tell your trusted circle your route and expected arrival time.',
      'Prefer main roads that are well lit and busy.',
      'Meet your walking partner at a public, well-lit place.',
    ],
  },
  {
    title: 'While walking',
    tips: [
      'Stay together with your partner for the whole route.',
      'Keep headphones off or at low volume so you hear your surroundings.',
      'Keep your phone in hand with the SOS button easy to reach.',
      'If something feels wrong, trust your instinct and move to a crowded place.',
    ],
  },
  {
    title: 'In an emergency',
    tips: [
      'Press SOS in the app — your trusted circle gets your live location.',
      'Call Police 15 or Rescue 1122 straight away.',
      'Go into a shop, mosque, pharmacy or any busy place.',
      'Shout for help and draw attention to yourself.',
    ],
  },
]
