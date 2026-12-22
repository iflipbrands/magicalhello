import { productConfig } from "@/lib/config";

const arrival = productConfig.session.arrivalWindowMinutes;

export const faqItems = [
  {
    question: "How does Magical Hello work?",
    answer:
      "Share your basic details, choose Santa, pay, and receive a private code. On a phone, install Magical Hello. Then activate and choose a time. A visit cannot start within five minutes of purchase.",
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
      "Visits are by appointment. There is no waiting room and no walk-up line. Choose an open time, then open Magical Hello when that visit is approaching.",
  },
  {
    question: "Can I schedule a call?",
    answer:
      "Yes! Choose from available dates and times. You'll receive a confirmation and reminder. Please open Magical Hello when your scheduled visit is approaching.",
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
    question: "Can I use my activation code on multiple devices?",
    answer:
      "No. Each code can be activated on one device only. Once activated, it stays on that device. Please choose carefully before activating.",
  },
  {
    question: "What devices can I use?",
    answer:
      "Magical Hello is designed for phones and tablets, and can also be accessed on supported desktop browsers.",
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
