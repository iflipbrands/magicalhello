import { productConfig } from "@/lib/config";

const arrival = productConfig.session.arrivalWindowMinutes;

export const faqItems = [
  {
    question: "How does Magical Hello work?",
    answer:
      "Share your basic details, choose Santa, pay, and receive a private code. Keep that code secret. After payment you wait in line for Santa, or you schedule a call. Three visits can run at once. Each visit is up to four minutes.",
  },
  {
    question: "Is this a live conversation?",
    answer:
      "Yes! Your child can speak to Santa and hear him respond during the conversation. Santa listens and responds to what your child says rather than playing a prerecorded message.",
  },
  {
    question: "Can I personalize Santa's conversation?",
    answer:
      "Before the visit, you choose Traditional Santa or Black Santa. We do not gather your child's details. When Santa comes on, introduce yourself and your child. Santa asks for the child's name and responds to what they say.",
  },
  {
    question: "Can we talk to Santa immediately?",
    answer:
      "Yes, if a Santa room is free. Only three visits can run at once. If all three are talking, the waiting room shows how many minutes until Santa. You can stay in line, or schedule a call for later.",
  },
  {
    question: "Can I schedule a call?",
    answer:
      "Yes! Choose from available dates and times. Please open the waiting room five minutes before the scheduled visit.",
  },
  {
    question: "What happens if I miss my scheduled time?",
    answer: `You have a ${arrival}-minute arrival window. If you don't join within that time, your reservation is released. You may then select another available time, subject to availability.`,
  },
  {
    question: "Can I reschedule?",
    answer:
      "Yes. You can choose another available time through your scheduling link. Your new time will depend on availability, so your original time is not guaranteed once changed.",
  },
  {
    question: "Can I give a Santa call as a gift?",
    answer:
      "Yes. A gift card code can be entered on the payment page. The total goes to zero, and the family receives their own secret Santa Pass code.",
  },
  {
    question: "Can I use my code on a phone, tablet, or computer?",
    answer:
      "Yes. The code is secret. Enter the code in the waiting room. The same Santa call works on a phone, tablet, or computer. Please do not share the code.",
  },
  {
    question: "What devices can I use?",
    answer:
      "You can use a phone, a tablet, or a computer in the browser. Magical Hello is a mobile-friendly website. You do not need to install an app.",
  },
  {
    question: "Is Magical Hello powered by AI?",
    answer:
      "Yes. Magical Hello uses AI-powered voice and video technology to create an interactive Santa experience. Santa's responses are generated during the conversation, making each visit unique.",
  },
  {
    question: "Should a parent be present?",
    answer:
      "Yes. A parent or guardian should start the experience, remain nearby, and supervise the conversation.",
  },
] as const;
