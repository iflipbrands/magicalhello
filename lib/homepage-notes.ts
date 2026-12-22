export type HomepageNote = {
  id: string;
  quote: string;
  name: string;
  by: string;
  testimonialId: string | null;
};

export const defaultHomepageNotes: HomepageNote[] = [
  {
    id: "home-note-1",
    quote: "She talked the whole time. Santa answered her, not a script.",
    name: "Jamie M.",
    by: "Parent of a 6 year old",
    testimonialId: null,
  },
  {
    id: "home-note-2",
    quote: "We chose a time after dinner. Four minutes, and she is still smiling about it.",
    name: "Edgar S.",
    by: "Parent of a 4 year old",
    testimonialId: null,
  },
  {
    id: "home-note-3",
    quote: "I stayed right there. It felt special, and it stayed small.",
    name: "Tamika W.",
    by: "Parent of a 7 year old",
    testimonialId: null,
  },
];
