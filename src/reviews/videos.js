// Patient videos shown in the reviews lounge (/info/reviews/).
// Only real videos: the clinic's own posts, or ones the patient agreed to share. Never invent a name or quote.
//
// Add one entry per video, in the order to show them. Files live in public/reviews/v/ and are made by
// scripts/prep-review-videos.sh from the raw downloads in "Duval pics/review-videos/drop-here/".
//
//   { file: '01.mp4', poster: '01.jpg', treatment: 'Ceramic veneers', name: 'Sara', year: 2025 }
//
// name is optional (leave it out and the card says "Patient").

export const REVIEW_VIDEOS = [];

/** How many empty frames the lounge shows while there are no videos yet. */
export const EMPTY_SLOTS = 7;
