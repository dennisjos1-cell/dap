export const PORTAL_NAME = "IBS Hyderabad — DAP Portal";
export const PORTAL_SUBTITLE = "Digital Assistantship Program";

export const PLATFORMS = [
  "Instagram",
  "YouTube",
  "Facebook",
  "LinkedIn",
  "X",
  "Threads",
  "Reddit",
];

export const EVENT_TYPES = [
  "MDP Program",
  "Conference / Seminar",
  "Guest Lecture",
  "Placement Talk / Story",
  "Alumni Interaction",
  "Club / Cultural Event",
  "IBSAT Campaign Event",
  "Campus / Canteen Feature",
  "Other",
];

export const DELIVERABLE_OPTIONS = [
  "Photos",
  "Instagram Reel",
  "YouTube Video / Shorts",
  "Interview / Byte",
  "Live Stories",
  "LinkedIn Post",
  "X / Threads Update",
];

export const SKILL_OPTIONS = [
  "Photography",
  "Videography",
  "Video Editing",
  "Reels & Trends",
  "Anchoring / Hosting",
  "Graphic Design",
  "Copywriting / Captions",
  "YouTube Long-form",
  "Reddit / X Engagement",
];

export const HEAD_PORTFOLIOS = [
  "Events & Operations",
  "Content & Campaigns",
  "Analytics, HR & HQ",
];

export const CONTENT_TYPES = [
  { value: "reel", label: "Instagram / Short Reel" },
  { value: "youtube_video", label: "YouTube Video" },
  { value: "photo_set", label: "Photo Set / Album" },
  { value: "interview", label: "Student / Speaker Interview" },
  { value: "meme_fun", label: "Fun / Meme / Viral Video" },
  { value: "ibsat_promo", label: "IBSAT Promo" },
  { value: "placement_story", label: "Placement Story" },
  { value: "campus_feature", label: "Campus / Canteen Feature" },
  { value: "other", label: "Other" },
];

export const CONTENT_CATEGORIES = [
  { value: "general", label: "General" },
  { value: "ibsat", label: "IBSAT Campaign (Oct–Dec)" },
  { value: "event", label: "Event Coverage" },
  { value: "placement", label: "Placements" },
  { value: "guest_speaker", label: "Guest Speakers" },
  { value: "alumni", label: "Alumni" },
  { value: "campus_canteen", label: "Campus & Canteen" },
  { value: "fun_viral", label: "Fun / Viral" },
  { value: "evergreen", label: "Evergreen Backup" },
];

export const STIPEND_STAGES = [
  { value: "draft", label: "Draft / Collecting Scores" },
  { value: "note_prepared", label: "Payment Note Prepared" },
  { value: "director_signed", label: "Signed by Director" },
  { value: "sent_to_hq", label: "Dispatched to HQ (20–25 days)" },
  { value: "paid", label: "Paid / Disbursed" },
];

export const DEFAULT_BRAND_SAFETY_RULES = [
  "Positive, constructive tone — zero negativity toward the college, faculty, or peers",
  "Nothing vulgar, indecent, profanity-laden, or explicit in visuals, audio, or captions",
  "Respectful of all religions, cultures, regions, and belief systems",
  "Factual claims (placements, events, IBSAT dates, speaker titles) are verified",
  "Subject consent respected for guest speakers, alumni, and placed students",
];

export const CONTENT_STATUS_LABELS = {
  submitted: "Pending Head Review",
  head_approved: "Awaiting Coordinator Sign-off",
  edits_requested: "Edits Requested",
  coordinator_approved: "Approved — Ready to Post",
  scheduled: "Scheduled",
  published: "Published",
  rejected: "Rejected",
};

export const EVENT_STATUS_LABELS = {
  pending: "Pending Assignment",
  assigned: "Team Assigned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const ATTENDANCE_LABELS = {
  assigned: "Assigned",
  checked_in: "Checked In",
  completed: "Completed",
  late: "Late",
  no_show: "No Show",
  excused: "Excused",
};

export const RECRUITMENT_STATUS_LABELS = {
  submitted: "Submitted",
  shortlisted: "Shortlisted",
  interviewed: "Interviewed",
  selected: "Selected",
  bench: "Bench",
  rejected: "Rejected",
};
