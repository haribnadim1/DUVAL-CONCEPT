// Patient videos shown in the reviews lounge (/info/reviews/).
// Only real videos: the clinic's own posts, or ones the patient agreed to share. Never invent a name or quote.
//
// Add one entry per video, in the order to show them. Files live in public/reviews/v/ and are made by
// scripts/prep-review-videos.sh from the raw downloads in "Duval pics/review-videos/drop-here/".
//
//   { file: '01.mp4', poster: '01.jpg', treatment: 'Ceramic veneers', name: 'Sara', year: 2025 }
//
// name and year are optional (with neither, the card says "Patient video").

// TODO(clinic): treatment, first name and year for each video. Until then the titles only describe
// what can be seen in the video, and no names are shown.
export const REVIEW_VIDEOS = [
  { file: '01.mp4', poster: '01.jpg', treatment: 'Smile design preview' },
  { file: '02.mp4', poster: '02.jpg', treatment: 'Seeing the new smile' },
  { file: '03.mp4', poster: '03.jpg', treatment: 'In the lounge' },
  { file: '04.mp4', poster: '04.jpg', treatment: 'A signed shirt for Dr. Duval' },
  { file: '05.mp4', poster: '05.jpg', treatment: 'In the treatment room' },
  { file: '06.mp4', poster: '06.jpg', treatment: 'In her own words' },
  { file: '07.mp4', poster: '07.jpg', treatment: 'After the visit' },
];

/** How many empty frames the lounge shows while there are no videos yet. */
export const EMPTY_SLOTS = 7;
